import prisma from "../lib/prisma.js";
import { getTodayChallenge } from "../services/challenges.js";
import {
  applyProgressDelta,
  awardPendingBadges,
  getProgressRecord,
} from "../services/progress.js";

export default async function challengeRoutes(app) {
  const auth = { onRequest: [app.authenticate] };

  app.get("/api/challenges/today", auth, async (req, reply) => {
    try {
      const result = await getTodayChallenge(req.user.userId);
      return reply.send(result);
    } catch (err) {
      console.error("Challenge generation failed:", err);
      return reply.status(500).send({ error: "Failed to generate challenge" });
    }
  });

  app.post("/api/challenges/today/complete", auth, async (req, reply) => {
    const userId = req.user.userId;
    const undo = !!req.body?.undo;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await prisma.$transaction(async (tx) => {
      const challenge = await tx.aiChallenge.findUnique({
        where: { userId_challengeDate: { userId, challengeDate: today } },
      });

      if (!challenge) {
        return { status: 404, body: { error: "No challenge found for today" } };
      }

      if (undo) {
        if (!challenge.completed) {
          return {
            status: 200,
            body: {
              challenge,
              alreadyUndone: true,
              progress: await getProgressRecord(tx, userId),
              newBadges: [],
            },
          };
        }

        const updatedChallenge = await tx.aiChallenge.update({
          where: { id: challenge.id },
          data: { completed: false },
        });

        const progress = await applyProgressDelta(tx, userId, -challenge.xpReward);

        return {
          status: 200,
          body: {
            challenge: updatedChallenge,
            xpEarned: -challenge.xpReward,
            progress,
            newBadges: [],
          },
        };
      }

      if (challenge.completed) {
        return {
          status: 200,
          body: {
            challenge,
            alreadyDone: true,
            progress: await getProgressRecord(tx, userId),
            newBadges: [],
          },
        };
      }

      const updatedChallenge = await tx.aiChallenge.update({
        where: { id: challenge.id },
        data: { completed: true },
      });

      await applyProgressDelta(tx, userId, challenge.xpReward);
      const newBadges = await awardPendingBadges(tx, userId);
      const progress = await getProgressRecord(tx, userId);

      return {
        status: 200,
        body: {
          challenge: updatedChallenge,
          xpEarned: challenge.xpReward,
          progress,
          newBadges,
        },
      };
    });

    return reply.status(result.status).send(result.body);
  });

  app.get("/api/challenges/history", auth, async (req, reply) => {
    const challenges = await prisma.aiChallenge.findMany({
      where: { userId: req.user.userId },
      orderBy: { challengeDate: "desc" },
      take: 30,
    });
    return reply.send({ challenges });
  });
}
