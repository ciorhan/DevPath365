import { Progress, Notes } from "./api.js";

// In-memory state — sourced from the API, not localStorage
export let S = {
  xp: 0,
  level: 1,
  streak: 0,
  bestStreak: 0,
  lastActive: null,
  dayCount: 1,
  completedDays: [],
  completedWeeks: [],
  completedTasks: {},
  completedProjects: [],
  passedCheckpoints: [],
  badges: [],
  notes: [],
  activeNoteId: null,
  notesEditMode: false,
  dailyNotes: {},
};

export function hydrateProgress(payload) {
  const {
    progress,
    completedWeeks = [],
    completedProjects = [],
    passedCheckpoints = [],
    badges = [],
    dailyLogs = [],
  } = payload;

  S.xp = progress?.xpTotal ?? 0;
  S.level = progress?.level ?? 1;
  S.streak = progress?.streakCurrent ?? 0;
  S.bestStreak = progress?.streakBest ?? 0;
  S.lastActive = progress?.lastActiveDate ?? null;
  S.dayCount = progress?.dayCount ?? 1;
  S.completedWeeks = completedWeeks;
  S.completedProjects = completedProjects;
  S.passedCheckpoints = passedCheckpoints;
  S.badges = badges;
  S.completedDays = dailyLogs
    .filter((log) => log.dayComplete)
    .map((log) => log.roadmapDay)
    .sort((a, b) => a - b);
  S.completedTasks = Object.fromEntries(
    dailyLogs.map((log) => [log.roadmapDay, Array.isArray(log.tasksCompleted) ? log.tasksCompleted : []]),
  );
  S.dailyNotes = Object.fromEntries(
    dailyLogs
      .filter((log) => log.note)
      .map((log) => [log.roadmapDay, log.note]),
  );
}

// Load state from the API
export async function loadState() {
  try {
    const [
      {
        progress,
        completedWeeks,
        completedProjects,
        passedCheckpoints,
        badges,
        dailyLogs,
      },
      { notes },
    ] = await Promise.all([Progress.get(), Notes.getAll()]);

    hydrateProgress({
      progress,
      completedWeeks,
      completedProjects,
      passedCheckpoints,
      badges,
      dailyLogs,
    });
    S.notes = notes;
  } catch (err) {
    console.error("Failed to load state:", err);
  }
}

// Handle badge notifications after any XP action
export function handleNewBadges(newBadges) {
  if (!newBadges?.length) return;
  newBadges.forEach((badge) => {
    S.badges.push(badge);
    // Show a toast for each new badge
    window.__toast?.(
      `${badge.icon} Badge unlocked: ${badge.name} (+${badge.xpReward} XP)`,
      "🏅",
    );
  });
}
