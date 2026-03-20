import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";

export default async function authRoutes(app) {
  // ── Register ────────────────────────────────────────────
  app.post(
    "/api/auth/register",
    {
      schema: {
        body: {
          type: "object",
          required: ["email", "username", "password"],
          properties: {
            email: { type: "string", format: "email" },
            username: { type: "string", minLength: 3 },
            password: { type: "string", minLength: 6 },
          },
        },
      },
    },
    async (req, reply) => {
      const { email, username, password } = req.body;

      // Check if email or username already taken
      const existing = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] },
      });
      if (existing) {
        return reply
          .status(409)
          .send({ error: "Email or username already taken" });
      }

      // Hash the password — never store plain text
      const passwordHash = await bcrypt.hash(password, 12);

      // Create user + their progress record in one transaction
      const user = await prisma.user.create({
        data: {
          email,
          username,
          passwordHash,
          progress: {
            create: {}, // creates Progress row with all defaults (xp:0, level:1, streak:0)
          },
        },
        select: { id: true, email: true, username: true, createdAt: true },
      });

      // Sign a JWT token
      const token = app.jwt.sign(
        { userId: user.id, username: user.username },
        { expiresIn: "30d" },
      );

      return reply.status(201).send({ user, token });
    },
  );

  // ── Login ───────────────────────────────────────────────
  app.post(
    "/api/auth/login",
    {
      schema: {
        body: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string" },
            password: { type: "string" },
          },
        },
      },
    },
    async (req, reply) => {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return reply.status(401).send({ error: "Invalid email or password" });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return reply.status(401).send({ error: "Invalid email or password" });
      }

      const token = app.jwt.sign(
        { userId: user.id, username: user.username },
        { expiresIn: "30d" },
      );

      return reply.send({
        user: { id: user.id, email: user.email, username: user.username },
        token,
      });
    },
  );

  // ── Me (get current user) ───────────────────────────────
  app.get(
    "/api/auth/me",
    {
      onRequest: [app.authenticate],
    },
    async (req, reply) => {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { id: true, email: true, username: true, createdAt: true },
      });
      if (!user) return reply.status(404).send({ error: "User not found" });
      return reply.send({ user });
    },
  );
}
