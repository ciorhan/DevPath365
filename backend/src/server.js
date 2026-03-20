import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import helmet from "@fastify/helmet";
import "dotenv/config";

const app = Fastify({ logger: true });

// ── Plugins ──────────────────────────────────────────────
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

// ── Auth decorator ────────────────────────────────────────
// This adds app.authenticate — any route can use it to require a valid JWT
app.decorate("authenticate", async (req, reply) => {
  try {
    await req.jwtVerify();
  } catch (err) {
    reply.status(401).send({ error: "Unauthorized" });
  }
});

// ── Routes ────────────────────────────────────────────────
import authRoutes from "./routes/auth.js";
import progressRoutes from "./routes/progress.js";
import notesRoutes from "./routes/notes.js";
import challengeRoutes from "./routes/challenges.js";

await app.register(authRoutes);
await app.register(progressRoutes);
await app.register(notesRoutes);
await app.register(challengeRoutes);

// ── Services ──────────────────────────────────────────
import { seedBadges } from "./services/badges.js";

try {
  await seedBadges(); // Ensure badges are in DB on startup
} catch (err) {
  app.log.error({ err }, "Badge seeding failed during startup");
}

// ── Health check ──────────────────────────────────────────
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

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

try {
  await app.listen({ port: PORT, host: "0.0.0.0" });
  console.log(`\n🚀 DevPath365 API running on http://localhost:${PORT}\n`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
