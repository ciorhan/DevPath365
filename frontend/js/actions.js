import { Progress, Notes } from "./api.js";
import { S, handleNewBadges } from "./state.js";
import { nav, renderSidebar } from "./router.js";

// ── Tasks ─────────────────────────────────────────────────
export async function toggleTask(day, taskId, xp, completed) {
  const prevTasks = [...(S.completedTasks[day] || [])];
  const wasCompletedDay = S.completedDays.includes(day);
  try {
    if (!S.completedTasks[day]) S.completedTasks[day] = [];
    if (completed) {
      if (!S.completedTasks[day].includes(taskId)) {
        S.completedTasks[day].push(taskId);
      }
    } else {
      S.completedTasks[day] = S.completedTasks[day].filter((t) => t !== taskId);
    }

    nav(location.hash || "#/today");

    const { progress, newBadges, dailyLog } = await Progress.toggleTask(
      day,
      taskId,
      xp,
      completed,
    );
    if (dailyLog) {
      S.completedTasks[day] = Array.isArray(dailyLog.tasksCompleted)
        ? dailyLog.tasksCompleted
        : [];
      if (dailyLog.dayComplete) {
        if (!S.completedDays.includes(day)) S.completedDays.push(day);
      } else {
        S.completedDays = S.completedDays.filter((d) => d !== day);
      }
    }
    S.xp = progress.xpTotal;
    S.level = progress.level;
    handleNewBadges(newBadges);
    window.__toast?.(
      `${completed ? "+" : "-"}${xp} XP`,
      completed ? "⚡" : "↩️",
    );
    renderSidebar(location.hash);
    nav(location.hash || "#/today");
  } catch (err) {
    S.completedTasks[day] = prevTasks;
    if (wasCompletedDay && !S.completedDays.includes(day)) {
      S.completedDays.push(day);
    }
    if (!wasCompletedDay) {
      S.completedDays = S.completedDays.filter((d) => d !== day);
    }
    nav(location.hash || "#/today");
    window.__toast?.(err.message || "Task update failed", "⚠️");
    console.error("toggleTask failed:", err);
  }
}

// ── Complete day ──────────────────────────────────────────
export async function completeDay() {
  const day = S.dayCount;
  if (S.completedDays.includes(day)) return;

  try {
    const tasks = (await import("./tasks.js")).dayTasks(day);
    const existingTasks = new Set(S.completedTasks[day] || []);
    const allTaskIds = tasks.map((t) => t.id);
    const remainingTaskXp = tasks
      .filter((t) => !existingTasks.has(t.id))
      .reduce((total, task) => total + task.xp, 0);
    const totalXP = remainingTaskXp + 50;

    const note = document.getElementById("dnt")?.value || "";
    const { progress, streak, newBadges } = await Progress.completeDay(
      day,
      totalXP,
      allTaskIds,
      note,
    );

    S.completedTasks[day] = allTaskIds;
    if (!S.completedDays.includes(day)) S.completedDays.push(day);
    S.dailyNotes[day] = note;
    S.xp = progress.xpTotal;
    S.level = progress.level;
    S.streak = progress.streakCurrent;
    S.bestStreak = progress.streakBest;
    S.lastActive = progress.lastActiveDate;
    S.dayCount = Math.max(S.dayCount, day);

    handleNewBadges(newBadges);
    window.__toast?.(`🔥 Day ${day} complete! Streak: ${streak} days`, "🎉");
    nav("#/today");
  } catch (err) {
    console.error("completeDay failed:", err);
  }
}

// ── Go to day ─────────────────────────────────────────────
export function gotoDay(d) {
  S.dayCount = d;
  nav("#/today");
}

// ── Save daily note ───────────────────────────────────────
export async function saveDailyNote(day) {
  const ta = document.getElementById("dnt");
  if (!ta) return;
  try {
    await Progress.saveDailyNote(day, ta.value);
    S.dailyNotes[day] = ta.value;
    window.__toast?.("Daily note saved!", "📝");
  } catch (err) {
    console.error("saveDailyNote failed:", err);
  }
}

// ── Weeks ─────────────────────────────────────────────────
export async function toggleWeek(w, xp, btn) {
  const isDone = S.completedWeeks.includes(w);
  try {
    const { progress, newBadges } = await Progress.completeWeek(w, xp, isDone);
    S.xp = progress.xpTotal;
    S.level = progress.level;
    if (isDone) {
      S.completedWeeks = S.completedWeeks.filter((n) => n !== w);
      btn.textContent = "Mark Done";
      btn.classList.remove("dn");
    } else {
      S.completedWeeks.push(w);
      btn.textContent = "✓ Done";
      btn.classList.add("dn");
      handleNewBadges(newBadges);
      window.__toast?.(`Week ${w} complete! +${xp.toLocaleString()} XP`, "🏆");
    }
    renderSidebar(location.hash);
  } catch (err) {
    console.error("toggleWeek failed:", err);
  }
}

// ── Projects ──────────────────────────────────────────────
export async function toggleProject(id, xp, btn) {
  const isDone = S.completedProjects.includes(id);
  try {
    const { progress, newBadges } = await Progress.shipProject(id, xp, isDone);
    S.xp = progress.xpTotal;
    S.level = progress.level;
    if (isDone) {
      S.completedProjects = S.completedProjects.filter((p) => p !== id);
      btn.textContent = "🚀 Mark as Shipped";
      btn.style.color = "var(--accent)";
      btn.style.borderColor = "var(--accent)";
      btn.style.background = "rgba(124,106,247,.1)";
    } else {
      S.completedProjects.push(id);
      btn.textContent = "✓ Shipped";
      btn.style.color = "var(--ok)";
      btn.style.borderColor = "var(--ok)";
      btn.style.background = "rgba(74,222,128,.08)";
      handleNewBadges(newBadges);
      window.__toast?.(`Project shipped! +${xp.toLocaleString()} XP`, "🚀");
    }
    renderSidebar(location.hash);
  } catch (err) {
    console.error("toggleProject failed:", err);
  }
}

// ── Checkpoints ───────────────────────────────────────────
export async function toggleCheckpoint(id, btn) {
  const isPassed = S.passedCheckpoints.includes(id);
  try {
    const { progress, newBadges } = await Progress.passCheckpoint(id, isPassed);

    if (isPassed) {
      S.passedCheckpoints = S.passedCheckpoints.filter((c) => c !== id);
    } else {
      S.passedCheckpoints.push(id);
      window.__toast?.("Checkpoint passed! +2000 XP", "🏁");
      handleNewBadges(newBadges);
    }
    S.xp = progress.xpTotal;
    S.level = progress.level;

    // Calculate AFTER updating S
    const nowPassed = S.passedCheckpoints.includes(id);
    btn.textContent = nowPassed ? "✓ PASSED" : "Mark as Passed";
    btn.classList.toggle("passed", nowPassed);

    btn
      .closest(".cpi")
      .querySelectorAll(".cpci")
      .forEach((el) => {
        el.classList.toggle("met", nowPassed);
        el.querySelector(".cdot").style.background = nowPassed
          ? "var(--ok)"
          : "var(--border)";
      });

    renderSidebar(location.hash);
  } catch (err) {
    console.error("toggleCheckpoint failed:", err);
  }
}

// ── Notes ─────────────────────────────────────────────────
export async function newNote() {
  try {
    const { note, progress, newBadges } = await Notes.create(
      "Untitled",
      "",
      "",
    );
    S.notes.unshift(note);
    S.activeNoteId = note.id;
    if (progress) {
      S.xp = progress.xpTotal;
      S.level = progress.level;
    }
    handleNewBadges(newBadges);
    nav("#/notes");
  } catch (err) {
    console.error("newNote failed:", err);
  }
}

export function openNote(id) {
  S.activeNoteId = id;
  S.notesEditMode = false;
  nav("#/notes");
}

export function handleNoteInput() {
  const titleEl = document.getElementById("nti");
  const bodyEl = document.getElementById("nbi");
  if (!titleEl || !bodyEl) return;

  const suggestedTitle = extractNoteTitle(bodyEl.value);
  if (suggestedTitle && titleEl.dataset.manualTitle !== "true") {
    titleEl.value = suggestedTitle;
  }
}

export function handleNoteEditorKeydown(event) {
  if (event.key !== "Tab") return;

  const editor = event.target;
  if (!(editor instanceof HTMLTextAreaElement)) return;

  event.preventDefault();

  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const indent = "    ";

  editor.value =
    editor.value.slice(0, start) + indent + editor.value.slice(end);
  editor.selectionStart = editor.selectionEnd = start + indent.length;

  handleNoteInput();
}

export function startNoteEdit() {
  if (!S.activeNoteId) return;
  S.notesEditMode = true;
  nav("#/notes");
}

export function cancelNoteEdit() {
  S.notesEditMode = false;
  nav("#/notes");
}

export function handleNoteTitleInput() {
  const titleEl = document.getElementById("nti");
  if (!titleEl) return;
  titleEl.dataset.manualTitle = titleEl.value.trim() ? "true" : "false";
}

export function initNotesEditor() {
  const titleEl = document.getElementById("nti");
  const bodyEl = document.getElementById("nbi");
  if (!titleEl || !bodyEl) return;

  const suggestedTitle = extractNoteTitle(bodyEl.value);
  const currentTitle = titleEl.value.trim();
  titleEl.dataset.manualTitle =
    currentTitle && currentTitle !== "Untitled" && currentTitle !== suggestedTitle
      ? "true"
      : "false";
}

export async function saveNote() {
  if (!S.activeNoteId) return;
  const title = document.getElementById("nti")?.value || "Untitled";
  const body = document.getElementById("nbi")?.value || "";
  const tag = document.getElementById("ntag")?.value || "";
  try {
    const { note } = await Notes.update(S.activeNoteId, title, body, tag);
    const idx = S.notes.findIndex((n) => n.id === S.activeNoteId);
    if (idx > -1) S.notes[idx] = note;
    S.notesEditMode = false;
    window.__toast?.("Note saved!", "📝");
    nav("#/notes");
  } catch (err) {
    window.__toast?.(err.message || "Note save failed", "⚠️");
    console.error("saveNote failed:", err);
  }
}

export async function deleteNote() {
  if (!S.activeNoteId) return;

  try {
    await Notes.delete(S.activeNoteId);
    S.notes = S.notes.filter((note) => note.id !== S.activeNoteId);
    S.activeNoteId = S.notes[0]?.id || null;
    S.notesEditMode = false;
    window.__toast?.("Note deleted", "🗑️");
    nav("#/notes");
  } catch (err) {
    window.__toast?.(err.message || "Note delete failed", "⚠️");
    console.error("deleteNote failed:", err);
  }
}

function extractNoteTitle(body = "") {
  const heading = body.match(/^\s{0,3}#{1,6}\s+(.+)$/m);
  return heading ? heading[1].trim() : "";
}
