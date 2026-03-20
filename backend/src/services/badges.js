import prisma from "../lib/prisma.js";

// Badge definitions — slug must be unique, matches the database
const BADGE_DEFINITIONS = [
  {
    slug: "first-blood",
    name: "First Blood",
    icon: "⚔️",
    xpReward: 100,
    description: "Complete your very first task",
  },
  {
    slug: "day-1",
    name: "Day One",
    icon: "🌱",
    xpReward: 100,
    description: "Complete your first day",
  },
  {
    slug: "week-1",
    name: "Week Warrior",
    icon: "📅",
    xpReward: 200,
    description: "Complete your first week",
  },
  {
    slug: "streak-3",
    name: "On Fire",
    icon: "🔥",
    xpReward: 150,
    description: "3-day streak",
  },
  {
    slug: "streak-7",
    name: "Unstoppable",
    icon: "⚡",
    xpReward: 300,
    description: "7-day streak",
  },
  {
    slug: "streak-30",
    name: "Legendary",
    icon: "👑",
    xpReward: 1000,
    description: "30-day streak",
  },
  {
    slug: "first-project",
    name: "Shipped It",
    icon: "🚀",
    xpReward: 300,
    description: "Ship your first project",
  },
  {
    slug: "five-projects",
    name: "Builder",
    icon: "🏗️",
    xpReward: 500,
    description: "Ship 5 projects",
  },
  {
    slug: "note-taker",
    name: "Note Taker",
    icon: "📝",
    xpReward: 100,
    description: "Write your first note",
  },
  {
    slug: "phase-1",
    name: "JS Warrior",
    icon: "🟨",
    xpReward: 500,
    description: "Complete Phase 1",
  },
  {
    slug: "phase-2",
    name: "API Builder",
    icon: "🔌",
    xpReward: 500,
    description: "Complete Phase 2",
  },
  {
    slug: "phase-3",
    name: "Frontend Craftsman",
    icon: "🎨",
    xpReward: 500,
    description: "Complete Phase 3",
  },
  {
    slug: "level-5",
    name: "Mid-level Dev",
    icon: "⭐",
    xpReward: 500,
    description: "Reach level 5",
  },
  {
    slug: "level-10",
    name: "Fullstack Founder",
    icon: "🏆",
    xpReward: 2000,
    description: "Reach level 10",
  },
  {
    slug: "xp-10k",
    name: "XP Grinder",
    icon: "💎",
    xpReward: 500,
    description: "Earn 10,000 XP",
  },
];

// Seed badges into DB if they don't exist yet
export async function seedBadges() {
  for (const badge of BADGE_DEFINITIONS) {
    await prisma.badge.upsert({
      where: { slug: badge.slug },
      create: badge,
      update: badge,
    });
  }
  console.log("✅ Badges seeded");
}

// Check and award any newly unlocked badges
export async function checkBadges(userId, db = prisma) {
  const [progress, completedProjects, completedWeeks, notes, existingBadges] =
    await Promise.all([
      db.progress.findUnique({ where: { userId } }),
      db.completedProject.count({ where: { userId } }),
      db.completedWeek.count({ where: { userId } }),
      db.note.count({ where: { userId } }),
      db.userBadge.findMany({
        where: { userId },
        select: { badge: { select: { slug: true } } },
      }),
    ]);

  const earned = new Set(existingBadges.map((ub) => ub.badge.slug));
  const toAward = [];

  const check = (slug, condition) => {
    if (condition && !earned.has(slug)) toAward.push(slug);
  };

  // Check every badge condition
  check("first-blood", progress.xpTotal > 0);
  check("day-1", progress.dayCount >= 1 && progress.xpTotal > 0);
  check("week-1", completedWeeks >= 1);
  check("streak-3", progress.streakCurrent >= 3);
  check("streak-7", progress.streakCurrent >= 7);
  check("streak-30", progress.streakCurrent >= 30);
  check("first-project", completedProjects >= 1);
  check("five-projects", completedProjects >= 5);
  check("note-taker", notes >= 1);
  check("level-5", progress.level >= 5);
  check("level-10", progress.level >= 10);
  check("xp-10k", progress.xpTotal >= 10000);

  // Phase badges — check if all weeks in a phase are done
  const weeksDone = await db.completedWeek.findMany({
    where: { userId },
    select: { weekNumber: true },
  });
  const weekNums = new Set(weeksDone.map((w) => w.weekNumber));
  const allDone = (from, to) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i).every((w) =>
      weekNums.has(w),
    );

  check("phase-1", allDone(1, 6));
  check("phase-2", allDone(7, 12));
  check("phase-3", allDone(13, 20));

  if (toAward.length === 0) return { newBadges: [], xpAwarded: 0 };

  // Award all new badges
  const newBadges = [];
  let xpAwarded = 0;
  for (const slug of toAward) {
    const badge = await db.badge.findUnique({ where: { slug } });
    if (!badge) continue;

    await db.userBadge.create({ data: { userId, badgeId: badge.id } });

    newBadges.push(badge);
    xpAwarded += badge.xpReward;
  }

  return { newBadges, xpAwarded };
}
