import { S } from "./state.js";
import { clearToken } from "./api.js";
import { vDash } from "./views/dashboard.js";
import { vToday } from "./views/today.js";
import { vCurriculum } from "./views/curriculum.js";
import { vProjects } from "./views/projects.js";
import { vNotes } from "./views/notes.js";
import { vCheckpoints } from "./views/checkpoints.js";
import { vResources } from "./views/resources.js";
import { vChallenge } from "./views/challenge.js";

const ROUTES = {
  "#/dashboard": vDash,
  "#/curriculum": vCurriculum,
  "#/today": vToday,
  "#/projects": vProjects,
  "#/notes": vNotes,
  "#/checkpoints": vCheckpoints,
  "#/resources": vResources,
  "#/challenge": vChallenge,
};

const TITLES = {
  "#/dashboard": "Dashboard",
  "#/curriculum": "Curriculum",
  "#/today": "Today's Plan",
  "#/projects": "Projects",
  "#/notes": "Notes",
  "#/checkpoints": "Checkpoints",
  "#/resources": "Resources",
  "#/challenge": "Daily Challenge",
};

let notesHotkeyAttached = false;

export async function nav(hash) {
  if (!hash || !ROUTES[hash]) hash = "#/dashboard";
  history.replaceState(null, "", hash);
  await render(hash);
}

async function render(hash) {
  const fn = ROUTES[hash] || ROUTES["#/dashboard"];
  document.getElementById("topbar").innerHTML = buildTopbar(
    TITLES[hash] || "Dashboard",
    hash,
  );
  document.getElementById("view").innerHTML = await fn();
  renderSidebar(hash);
  afterRender(hash);
}

function buildTopbar(title, hash) {
  const d = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return `
    <div class="pg-title">${title}</div>
    <div class="tb-right">
      <span class="tb-date">${d}</span>
      <button class="btn-p" onclick="nav('#/today')">📅 Today</button>
      <button onclick="logout()" style="background:none;border:1px solid var(--border);color:var(--muted);font-family:var(--mono);font-size:10px;padding:6px 12px;border-radius:6px;cursor:pointer">Logout</button>
    </div>`;
}

export function renderSidebar(activeHash) {
  const links = [
    { h: "#/dashboard", i: "⊞", l: "Dashboard" },
    { h: "#/curriculum", i: "📋", l: "Curriculum" },
    { h: "#/today", i: "📅", l: "Today's Plan" },
    { h: "#/projects", i: "🚀", l: "Projects" },
    { h: "#/notes", i: "📝", l: "Notes" },
    { h: "#/checkpoints", i: "🏁", l: "Checkpoints" },
    { h: "#/resources", i: "📚", l: "Resources" },
    { h: "#/challenge", i: "🧠", l: "Daily Challenge (AI Generated)" },
  ];

  const lv = S.level || 1;
  const XP_LEVELS = [
    0, 500, 1200, 2500, 4500, 7500, 12000, 18000, 26000, 36000, 50000,
  ];
  const LVL_NAMES = [
    "",
    "Novice",
    "Apprentice",
    "Developer",
    "Engineer",
    "Senior Dev",
    "Architect",
    "Tech Lead",
    "CTO",
    "Legend",
    "Founder",
  ];
  const cur = XP_LEVELS[lv] || 0;
  const nxt = XP_LEVELS[lv + 1] || cur + 1000;
  const pct = Math.min(100, ((S.xp - cur) / (nxt - cur)) * 100);

  document.getElementById("sidebar").innerHTML = `
    <div class="logo">
      <div class="logo-name">DevPath 365</div>
      <div class="logo-sub">FULLSTACK JOURNEY // 2025–2026</div>
    </div>
    <div class="xp-wrap">
      <div class="xp-top">
        <span class="lvl-pill">LVL ${lv} — ${LVL_NAMES[lv]}</span>
        <span class="xp-lbl">${S.xp.toLocaleString()} / ${nxt.toLocaleString()} XP</span>
      </div>
      <div class="xp-track"><div class="xp-fill" style="width:${pct}%"></div></div>
    </div>
    <div class="str-wrap">
      <span class="str-fire">🔥</span>
      <div class="str-info">
        <div class="str-num">${S.streak}</div>
        <div class="str-lbl">day streak</div>
      </div>
      <div style="margin-left:auto;text-align:right">
        <div class="str-best">Best: ${S.bestStreak}</div>
      </div>
    </div>
    <nav class="nav">
      <div class="nav-grp">Navigate</div>
      ${links
        .map(
          (n) => `
        <button class="nl${activeHash === n.h ? " act" : ""}" onclick="nav('${n.h}')">
          <span class="nl-icon">${n.i}</span>${n.l}
        </button>`,
        )
        .join("")}
      <div class="nav-grp" style="margin-top:10px">Phases</div>
      ${window.PHASES.map(
        (p) => `
  <button class="np" onclick="nav('#/curriculum'); setTimeout(()=>scrollToPhase(${p.id}),50)">
    <div class="pdot" style="background:${p.color}"></div>
    <span>P${p.id}: ${p.name.split(" ").slice(0, 2).join(" ")}</span>
  </button>`,
      ).join("")}
    </nav>`;
}

function afterRender(hash) {
  if (hash === "#/notes" && !notesHotkeyAttached) {
    document.addEventListener("keydown", onNotesKeydown);
    notesHotkeyAttached = true;
  }
  if (hash === "#/notes") {
    window.initNotesEditor?.();
  }
}

function onNotesKeydown(e) {
  if (location.hash !== "#/notes") return;
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    window.saveNote?.();
  }
}

export function scrollToPhase(id) {
  const phases = document.querySelectorAll(".pb");
  const target = phases[id - 1];
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
}

window.scrollToPhase = scrollToPhase;

window.nav = nav;
window.logout = () => {
  clearToken();
  location.reload();
};
