import prisma from "../lib/prisma.js";
import { checkBadges } from "./badges.js";

export const XP_LEVELS = [
  0, 500, 1200, 2500, 4500, 7500, 12000, 18000, 26000, 36000, 50000,
];

export function calculateLevel(xp) {
  let level = 1;
  for (let i = 1; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i]) level = i + 1;
    else break;
  }
  return Math.min(level, 10);
}

export async function getProgressRecord(db, userId) {
  return db.progress.findUnique({ where: { userId } });
}

export async function setProgressXp(db, userId, nextXp, extraData = {}) {
  const safeXp = Math.max(0, nextXp);
  return db.progress.update({
    where: { userId },
    data: {
      xpTotal: safeXp,
      level: calculateLevel(safeXp),
      ...extraData,
    },
  });
}

export async function applyProgressDelta(db, userId, delta, extraData = {}) {
  const progress = await getProgressRecord(db, userId);
  return setProgressXp(db, userId, progress.xpTotal + delta, extraData);
}

export async function awardPendingBadges(db, userId) {
  const newBadges = [];

  while (true) {
    const { newBadges: batch, xpAwarded } = await checkBadges(userId, db);
    if (!batch.length) break;

    newBadges.push(...batch);

    if (xpAwarded > 0) {
      await applyProgressDelta(db, userId, xpAwarded);
    }
  }

  return newBadges;
}

function normalizeTasks(tasks) {
  return Array.isArray(tasks) ? tasks : [];
}

export async function buildProgressPayload(db, userId) {
  const [
    progress,
    completedWeeks,
    completedProjects,
    checkpoints,
    badges,
    dailyLogs,
  ] = await Promise.all([
    db.progress.findUnique({ where: { userId } }),
    db.completedWeek.findMany({
      where: { userId },
      select: { weekNumber: true },
    }),
    db.completedProject.findMany({
      where: { userId },
      select: { projectId: true },
    }),
    db.userCheckpoint.findMany({
      where: { userId },
      select: { checkpointId: true },
    }),
    db.userBadge.findMany({
      where: { userId },
      include: { badge: true },
    }),
    db.dailyLog.findMany({
      where: { userId },
      orderBy: { roadmapDay: "asc" },
      select: {
        roadmapDay: true,
        logDate: true,
        tasksCompleted: true,
        note: true,
        xpEarned: true,
        dayComplete: true,
      },
    }),
  ]);

  return {
    progress,
    completedWeeks: completedWeeks.map((w) => w.weekNumber),
    completedProjects: completedProjects.map((p) => p.projectId),
    passedCheckpoints: checkpoints.map((c) => c.checkpointId),
    badges: badges.map((ub) => ub.badge),
    dailyLogs: dailyLogs.map((log) => ({
      roadmapDay: log.roadmapDay,
      logDate: log.logDate,
      tasksCompleted: normalizeTasks(log.tasksCompleted),
      note: log.note || "",
      xpEarned: log.xpEarned,
      dayComplete: log.dayComplete,
    })),
  };
}

export async function getProgressPayload(userId) {
  return buildProgressPayload(prisma, userId);
}
