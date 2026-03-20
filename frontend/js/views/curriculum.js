import { S } from "../state.js";
import { PHASES } from "../data.js";

export function vCurriculum() {
  return `
    <div class="ins" style="margin-bottom:22px">
      <div class="ins-t">🗺️ Your 54-Week Map</div>
      <div class="ins-b">9 phases, each building on the last. Every phase ends with a piece of your BookIt capstone. By week 54, you'll have a production SaaS app and 20+ portfolio projects.</div>
    </div>
    ${PHASES.map(
      (p) => `
      <div class="pb">
        <div class="phd" style="border-left:4px solid ${p.color}">
          <div class="phd-num" style="color:${p.color}">Phase ${p.id} · Weeks ${p.weeks}</div>
          <div><div class="phd-t">${p.name}</div><div class="phd-d">${p.desc}</div></div>
        </div>
        <div class="pbody">${p.weeks_data
          .map((wd) => {
            const done = S.completedWeeks.includes(wd.w);
            return `<div class="wr">
            <div style="flex-shrink:0"><div class="wn">Week ${wd.w}</div></div>
            <div style="flex:1">
              <div class="wt">${wd.title}</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">${wd.topics.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
              <div class="wp">🚀 ${wd.project}</div>
            </div>
            <div class="wr-r">
              <div class="wxp">+${wd.xp.toLocaleString()} XP</div>
              <button class="btn-wd${done ? " dn" : ""}" onclick="toggleWeek(${wd.w},${wd.xp},this)">${done ? "✓ Done" : "Mark Done"}</button>
            </div>
          </div>`;
          })
          .join("")}</div>
      </div>`,
    ).join("")}`;
}
