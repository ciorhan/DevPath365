import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import helmet from "@fastify/helmet";
import "dotenv/config";

import authRoutes from "./routes/auth.js";
import progressRoutes from "./routes/progress.js";
import notesRoutes from "./routes/notes.js";
import challengeRoutes from "./routes/challenges.js";
import { seedBadges } from "./services/badges.js";

let appPromise;

async function createApp() {
  const app = Fastify({ logger: true });

  await app.register(helmet);

  await app.register(cors, {
    origin: [
      "http://localhost:5500",
      "http://127.0.0.1:5500",
      "http://localhost:3000",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  });

  await app.register(jwt, {
    secret: process.env.JWT_SECRET,
  });

  app.decorate("authenticate", async (req, reply) => {
    try {
      await req.jwtVerify();
    } catch (err) {
      reply.status(401).send({ error: "Unauthorized" });
    }
  });

  await app.register(authRoutes);
  await app.register(progressRoutes);
  await app.register(notesRoutes);
  await app.register(challengeRoutes);

  try {
    await seedBadges();
  } catch (err) {
    app.log.error({ err }, "Badge seeding failed during startup");
  }

  app.get("/", async () => {
    return {
      status: "ok",
      service: "DevPath365 API",
      health: "/health",
    };
  });

  app.get("/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  await app.ready();
  return app;
}

export async function getApp() {
  if (!appPromise) {
    appPromise = createApp();
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await getApp();

  await new Promise((resolve, reject) => {
    res.on("finish", resolve);
    res.on("error", reject);
    app.server.emit("request", req, res);
  });
}

if (!process.env.VERCEL) {
  const app = await getApp();
  const PORT = process.env.PORT || 3001;

  try {
    await app.listen({ port: PORT, host: "0.0.0.0" });
    console.log(`\n🚀 DevPath365 API running on http://localhost:${PORT}\n`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
