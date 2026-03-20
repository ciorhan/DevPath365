import Anthropic from "@anthropic-ai/sdk";
import prisma from "../lib/prisma.js";

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const PHASE_TOPICS = {
  1: "JavaScript fundamentals — closures, promises, async/await, DOM manipulation",
  2: "Node.js and Fastify REST APIs — routing, JWT auth, hooks, JSON Schema",
  3: "React and Next.js — components, hooks, state management, SSR",
  4: "PostgreSQL and databases — SQL queries, indexes, Prisma ORM, Redis",
  5: "WebSockets and real-time features — Socket.io, rooms, chat systems",
  6: "React Native and mobile — Expo, navigation, device APIs",
  7: "AI integration — Claude API, embeddings, LangChain, prompt engineering",
  8: "Docker and DevOps — CI/CD, GitHub Actions, deployment, monitoring",
  9: "SaaS launch — SEO, analytics, business setup, portfolio",
};

const FALLBACK_CHALLENGES = [
  {
    title: "Build A Tiny Example",
    prompt:
      "Create a focused mini-example around the current topic. Keep it small enough to finish in 20-30 minutes, but make sure it actually runs and produces a visible result.",
    hint:
      "Start from the smallest working version first, then add one meaningful improvement.",
    xpReward: 150,
  },
  {
    title: "Debug The Edge Case",
    prompt:
      "Pick one realistic edge case in the current topic and implement a fix for it. Validate the result by reproducing the issue first and then confirming the fix.",
    hint:
      "Describe the failure in one sentence before you touch the code. That usually makes the solution clearer.",
    xpReward: 150,
  },
  {
    title: "Explain While Building",
    prompt:
      "Implement a small task in the current topic, but write down the reasoning for every major step. The goal is to both finish the task and prove that you understand the mechanism behind it.",
    hint:
      "If you cannot explain a step simply, isolate that part and test it separately.",
    xpReward: 150,
  },
];

function getPhase(week) {
  const ranges = {
    1: [1, 6],
    2: [7, 12],
    3: [13, 20],
    4: [21, 28],
    5: [29, 30],
    6: [31, 38],
    7: [39, 46],
    8: [47, 52],
    9: [53, 54],
  };
  return (
    Object.entries(ranges).find(([, r]) => week >= r[0] && week <= r[1])?.[0] ||
    "1"
  );
}

function getProgressContext(progress) {
  const week = Math.max(1, Math.ceil((progress?.dayCount || 1) / 7));
  const phase = getPhase(week);
  const topic = PHASE_TOPICS[phase];
  return { week, phase, topic };
}

function hashSeed(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function buildFallbackChallenge(userId, dateKey, topic, week) {
  const template =
    FALLBACK_CHALLENGES[hashSeed(`${userId}:${dateKey}`) % FALLBACK_CHALLENGES.length];
  return {
    title: `${template.title}`,
    prompt: `${template.prompt} Focus area for today: ${topic}. Treat it as a Week ${week} drill and finish with one concrete output or code snippet.`,
    hint: template.hint,
    xpReward: template.xpReward,
    source: "fallback",
  };
}

async function generateAiChallenge(topic, week) {
  if (!anthropic) {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }

  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a senior fullstack developer creating a daily coding challenge for a developer currently learning: ${topic} (Week ${week} of their journey).

Create a focused, practical challenge that takes 20-30 minutes to complete.
It must be specific, actionable, and directly related to the topic.

Respond with ONLY a valid JSON object, no markdown, no explanation:
{
  "title": "short challenge title (max 8 words)",
  "prompt": "detailed challenge description with specific requirements (2-4 sentences)",
  "hint": "a helpful hint without giving away the solution",
  "xpReward": 150
}`,
      },
    ],
  });

  const text = message.content[0]?.text?.trim() || "";
  const json = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(json);

  return {
    title: parsed.title,
    prompt: parsed.prompt,
    hint: parsed.hint,
    xpReward: parsed.xpReward || 150,
    source: "ai",
  };
}

export async function generateChallenge(userId, today = new Date()) {
  const progress = await prisma.progress.findUnique({ where: { userId } });
  const { week, topic } = getProgressContext(progress);
  const dateKey = today.toISOString().slice(0, 10);

  try {
    return await generateAiChallenge(topic, week);
  } catch (error) {
    console.error("AI challenge generation failed, using fallback:", error);
    return buildFallbackChallenge(userId, dateKey, topic, week);
  }
}

export async function getTodayChallenge(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await prisma.aiChallenge.findUnique({
    where: { userId_challengeDate: { userId, challengeDate: today } },
  });
  if (existing) {
    return {
      challenge: existing,
      fallback: existing.source === "fallback",
    };
  }

  const challenge = await generateChallenge(userId, today);

  const created = await prisma.aiChallenge.create({
    data: {
      userId,
      challengeDate: today,
      prompt: challenge.prompt,
      topic: challenge.title,
      hint: challenge.hint,
      xpReward: challenge.xpReward || 150,
      source: challenge.source || "ai",
    },
  });

  return {
    challenge: created,
    fallback: created.source === "fallback",
  };
}
