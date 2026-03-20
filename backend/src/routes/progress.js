import prisma from "../lib/prisma.js";
import {
  applyProgressDelta,
  awardPendingBadges,
  buildProgressPayload,
  getProgressRecord,
  setProgressXp,
} from "../services/progress.js";

export default async function progressRoutes(app) {
  const auth = { onRequest: [app.authenticate] };

  app.get("/api/progress", auth, async (req, reply) => {
    const userId = req.user.userId;
    return reply.send(await buildProgressPayload(prisma, userId));
  });

  app.post("/api/progress/day/complete", auth, async (req, reply) => {
    const userId = req.user.userId;
    const { day, xpEarned, tasksCompleted, note } = req.body;
    const roadmapDay = Number(day);
    const safeTasks = Array.isArray(tasksCompleted) ? tasksCompleted : [];
    const safeXp = Number(xpEarned) || 0;

    const result = await prisma.$transaction(async (tx) => {
      const today = startOfToday();
      const existingLog = await tx.dailyLog.findUnique({
        where: { userId_roadmapDay: { userId, roadmapDay } },
      });

      const mergedTasks = mergeTasks(existingLog?.tasksCompleted, safeTasks);
      const wasComplete = existingLog?.dayComplete ?? false;
      const totalLogXp = wasComplete
        ? existingLog.xpEarned
        : (existingLog?.xpEarned || 0) + safeXp;
      const progress = await getProgressRecord(tx, userId);
      const lastActive = normalizeDate(progress.lastActiveDate);
      const yesterday = addDays(today, -1);

      let newStreak = progress.streakCurrent;
      if (!wasComplete) {
        if (lastActive?.getTime() === yesterday.getTime()) {
          newStreak = progress.streakCurrent + 1;
        } else if (lastActive?.getTime() === today.getTime()) {
          newStreak = progress.streakCurrent;
        } else {
          newStreak = 1;
        }
      }

      await tx.dailyLog.upsert({
        where: { userId_roadmapDay: { userId, roadmapDay } },
        create: {
          userId,
          roadmapDay,
          logDate: today,
          tasksCompleted: mergedTasks,
          note,
          xpEarned: totalLogXp,
          dayComplete: true,
        },
        update: {
          logDate: today,
          tasksCompleted: mergedTasks,
          note,
          xpEarned: totalLogXp,
          dayComplete: true,
        },
      });

      let updatedProgress = progress;
      if (!wasComplete) {
        updatedProgress = await setProgressXp(tx, userId, progress.xpTotal + safeXp, {
          streakCurrent: newStreak,
          streakBest: Math.max(progress.streakBest, newStreak),
          lastActiveDate: today,
          dayCount: Math.max(progress.dayCount, roadmapDay),
        });
      } else {
        updatedProgress = await tx.progress.update({
          where: { userId },
          data: {
            dayCount: Math.max(progress.dayCount, roadmapDay),
          },
        });
      }

      const newBadges = await awardPendingBadges(tx, userId);
      const finalProgress = await getProgressRecord(tx, userId);

      return {
        progress: finalProgress,
        streak: finalProgress.streakCurrent,
        newBadges,
      };
    });

    return reply.send(result);
  });

  app.post("/api/progress/task/toggle", auth, async (req, reply) => {
    const userId = req.user.userId;
    const { day, taskId, xp, completed } = req.body;
    const roadmapDay = Number(day);
    const taskXp = Number(xp) || 0;

    const result = await prisma.$transaction(async (tx) => {
      const today = startOfToday();
      const log = await tx.dailyLog.findUnique({
        where: { userId_roadmapDay: { userId, roadmapDay } },
      });
      const existingTasks = Array.isArray(log?.tasksCompleted)
        ? log.tasksCompleted
        : [];
      const alreadyChecked = existingTasks.includes(taskId);

      if ((completed && alreadyChecked) || (!completed && !alreadyChecked)) {
        return {
          progress: await getProgressRecord(tx, userId),
          newBadges: [],
          dailyLog: {
            roadmapDay,
            tasksCompleted: existingTasks,
            dayComplete: log?.dayComplete ?? false,
          },
        };
      }

      const tasks = completed
        ? mergeTasks(existingTasks, [taskId])
        : removeTask(existingTasks, taskId);
      const brokeCompletedDay = !completed && (log?.dayComplete ?? false);
      const xpDelta = (completed ? taskXp : -taskXp) + (brokeCompletedDay ? -50 : 0);
      const nextDayComplete = brokeCompletedDay ? false : (log?.dayComplete ?? false);

      await tx.dailyLog.upsert({
        where: { userId_roadmapDay: { userId, roadmapDay } },
        create: {
          userId,
          roadmapDay,
          logDate: today,
          tasksCompleted: tasks,
          xpEarned: Math.max(0, xpDelta),
          dayComplete: nextDayComplete,
        },
        update: {
          tasksCompleted: tasks,
          xpEarned: Math.max(0, (log?.xpEarned || 0) + xpDelta),
          dayComplete: nextDayComplete,
        },
      });

      await applyProgressDelta(tx, userId, xpDelta);
      const newBadges = completed ? await awardPendingBadges(tx, userId) : [];
      const updatedLog = await tx.dailyLog.findUnique({
        where: { userId_roadmapDay: { userId, roadmapDay } },
        select: {
          roadmapDay: true,
          tasksCompleted: true,
          dayComplete: true,
        },
      });

      return {
        progress: await getProgressRecord(tx, userId),
        newBadges,
        dailyLog: updatedLog,
      };
    });

    return reply.send(result);
  });

  app.post("/api/progress/day/note", auth, async (req, reply) => {
    const userId = req.user.userId;
    const { day, note } = req.body;
    const roadmapDay = Number(day);

    const saved = await prisma.dailyLog.upsert({
      where: { userId_roadmapDay: { userId, roadmapDay } },
      create: {
        userId,
        roadmapDay,
        logDate: startOfToday(),
        note,
        tasksCompleted: [],
        xpEarned: 0,
        dayComplete: false,
      },
      update: { note },
      select: {
        roadmapDay: true,
        note: true,
        dayComplete: true,
        tasksCompleted: true,
      },
    });

    return reply.send({ dailyLog: saved });
  });

  app.post("/api/progress/week/:id/complete", auth, async (req, reply) => {
    const userId = req.user.userId;
    const weekNumber = parseInt(req.params.id);
    const { xp, undo } = req.body;
    const delta = Number(xp) || 0;

    const result = await prisma.$transaction(async (tx) => {
      if (undo) {
        await tx.completedWeek.deleteMany({ where: { userId, weekNumber } });
        await applyProgressDelta(tx, userId, -delta);
        return { progress: await getProgressRecord(tx, userId), newBadges: [] };
      }

      await tx.completedWeek.upsert({
        where: { userId_weekNumber: { userId, weekNumber } },
        create: { userId, weekNumber },
        update: {},
      });

      await applyProgressDelta(tx, userId, delta);
      const newBadges = await awardPendingBadges(tx, userId);

      return {
        progress: await getProgressRecord(tx, userId),
        newBadges,
      };
    });

    return reply.send(result);
  });

  app.post("/api/progress/project/:id/ship", auth, async (req, reply) => {
    const userId = req.user.userId;
    const projectId = parseInt(req.params.id);
    const { xp, undo } = req.body;
    const delta = Number(xp) || 0;

    const result = await prisma.$transaction(async (tx) => {
      if (undo) {
        await tx.completedProject.deleteMany({
          where: { userId, projectId },
        });
        await applyProgressDelta(tx, userId, -delta);
        return { progress: await getProgressRecord(tx, userId), newBadges: [] };
      }

      await tx.completedProject.upsert({
        where: { userId_projectId: { userId, projectId } },
        create: { userId, projectId },
        update: {},
      });

      await applyProgressDelta(tx, userId, delta);
      const newBadges = await awardPendingBadges(tx, userId);

      return {
        progress: await getProgressRecord(tx, userId),
        newBadges,
      };
    });

    return reply.send(result);
  });

  app.post("/api/progress/checkpoint/:id/pass", auth, async (req, reply) => {
    const userId = req.user.userId;
    const checkpointId = parseInt(req.params.id);
    const { undo } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      if (undo) {
        await tx.userCheckpoint.deleteMany({
          where: { userId, checkpointId },
        });
        await applyProgressDelta(tx, userId, -2000);
        return { progress: await getProgressRecord(tx, userId), newBadges: [] };
      }

      await tx.userCheckpoint.upsert({
        where: { userId_checkpointId: { userId, checkpointId } },
        create: { userId, checkpointId },
        update: {},
      });

      await applyProgressDelta(tx, userId, 2000);
      const newBadges = await awardPendingBadges(tx, userId);

      return {
        progress: await getProgressRecord(tx, userId),
        newBadges,
      };
    });

    return reply.send(result);
  });
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function normalizeDate(value) {
  if (!value) return null;
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function mergeTasks(existingTasks, incomingTasks) {
  const current = Array.isArray(existingTasks) ? existingTasks : [];
  return [...new Set([...current, ...incomingTasks])];
}

function removeTask(existingTasks, taskId) {
  const current = Array.isArray(existingTasks) ? existingTasks : [];
  return current.filter((task) => task !== taskId);
}
