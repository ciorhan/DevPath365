import { S } from "../state.js";
import { PROJECTS } from "../data.js";

export function vProjects() {
  const tc = {
    mini: "#7c6af7",
    feature: "#6af7c8",
    monthly: "#fbbf24",
    capstone: "#f76a8a",
  };
  return `
    <div class="sh" style="margin-bottom:18px">
      <div class="st">Project Tracker</div>
      <span class="bdg">${S.completedProjects.length} shipped</span>
    </div>
    <div class="pg">${PROJECTS.map((p) => {
      const done = S.completedProjects.includes(p.id);
      const act = p.status === "active";
      const c = tc[p.type] || "#7c6af7";
      return `<div class="pc">
        <div class="ppt" style="background:${c}20;color:${c};border:1px solid ${c}40">Phase ${p.phase} · ${p.type.toUpperCase()}</div>
        <div class="pn">${p.name}</div>
        <div class="pd">${p.desc}</div>
        <div class="pst">${p.stack.map((s) => `<span class="stag">${s}</span>`).join("")}</div>
        <div class="pf2">
          <span class="sp ${done ? "s-dn" : act ? "s-ac" : "s-lk"}">${done ? "✓ SHIPPED" : act ? "▶ ACTIVE" : "🔒 LOCKED"}</span>
          <span class="px">+${p.xp.toLocaleString()} XP</span>
        </div>
        ${
          act || done
            ? `<button class="bsh" onclick="toggleProject(${p.id},${p.xp},this)"
          style="background:${done ? "rgba(74,222,128,.08)" : "rgba(124,106,247,.1)"};border:1px solid ${done ? "var(--ok)" : "var(--accent)"};color:${done ? "var(--ok)" : "var(--accent)"}">
          ${done ? "✓ Shipped" : "🚀 Mark as Shipped"}
        </button>`
            : ""
        }
      </div>`;
    }).join("")}</div>`;
}
