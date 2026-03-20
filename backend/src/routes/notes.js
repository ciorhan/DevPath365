import prisma from "../lib/prisma.js";
import { awardPendingBadges, getProgressRecord } from "../services/progress.js";

export default async function notesRoutes(app) {
  const auth = { onRequest: [app.authenticate] };

  // ── GET /api/notes ────────────────────────────────────
  app.get("/api/notes", auth, async (req, reply) => {
    const notes = await prisma.note.findMany({
      where: { userId: req.user.userId },
      orderBy: { updatedAt: "desc" },
    });
    return reply.send({ notes });
  });

  // ── POST /api/notes ───────────────────────────────────
  app.post("/api/notes", auth, async (req, reply) => {
    const { title, body, tag } = req.body;
    const result = await prisma.$transaction(async (tx) => {
      const note = await tx.note.create({
        data: {
          userId: req.user.userId,
          title: title || "Untitled",
          body,
          tag,
        },
      });
      const newBadges = await awardPendingBadges(tx, req.user.userId);
      return {
        note,
        newBadges,
        progress: await getProgressRecord(tx, req.user.userId),
      };
    });
    return reply.status(201).send(result);
  });

  // ── PUT /api/notes/:id ────────────────────────────────
  app.put("/api/notes/:id", auth, async (req, reply) => {
    const { title, body, tag } = req.body;

    // Make sure the note belongs to this user
    const existing = await prisma.note.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return reply.status(404).send({ error: "Note not found" });

    const note = await prisma.note.update({
      where: { id: req.params.id },
      data: { title, body, tag },
    });
    return reply.send({ note });
  });

  // ── DELETE /api/notes/:id ─────────────────────────────
  app.delete("/api/notes/:id", auth, async (req, reply) => {
    const existing = await prisma.note.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return reply.status(404).send({ error: "Note not found" });

    await prisma.note.delete({ where: { id: req.params.id } });
    return reply.status(204).send();
  });
}
