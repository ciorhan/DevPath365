import { S } from "../state.js";
import { PHASES } from "../data.js";
import { dayTasks } from "../tasks.js";

export function vToday() {
  const day = S.dayCount;
  const week = Math.ceil(day / 7);
  const phase =
    PHASES.find((p) => {
      const [a, b] = p.weeks.split("–").map(Number);
      return week >= a && week <= b;
    }) || PHASES[0];
  const wd = phase.weeks_data.find((w) => w.w === week) || phase.weeks_data[0];
  const tasks = dayTasks(day);
  const done = S.completedTasks[day] || [];
  const DAY_N = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const ws = (week - 1) * 7 + 1;
  const totalXP = tasks.reduce((a, t) => a + t.xp, 0);
  const isDayDone = S.completedDays.includes(day);
  const completeDayReward = totalXP + 50;

  const cal = DAY_N.map((dn, i) => {
    const d = ws + i;
    const isT = d === day;
    const isD = S.completedDays.includes(d);
    const isFu = d > day;
    return `<div class="dc${isT ? " td" : ""}${isD ? " dn" : ""}${isFu ? " lk" : ""}" onclick="${!isFu ? `gotoDay(${d})` : ""}">
      <div class="dn-name">${dn}</div>
      <div class="dn-num" style="color:${isT ? "var(--accent)" : isD ? "var(--ok)" : "var(--text)"}">${d}</div>
      <div class="dn-ico">${isD ? "✅" : isT ? "👉" : isFu ? "🔒" : "○"}</div>
    </div>`;
  }).join("");

  return `
    <div style="margin-bottom:22px">
      <div style="font-family:var(--mono);font-size:10px;color:var(--dim);margin-bottom:6px">${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
      <div style="font-family:var(--sans);font-size:22px;font-weight:800;margin-bottom:3px">Day ${day} — ${wd.title}</div>
      <div style="font-size:12px;color:var(--muted)">${phase.name} · Week ${week}</div>
    </div>
    <div class="wcal">${cal}</div>
    <div class="g3">
      <div>
        <div class="sh"><div class="st">Today's Schedule</div><span class="bdg">+${totalXP} XP</span></div>
        <div class="card">${tasks
          .map((t) => {
            const d2 = done.includes(t.id);
            return `<div class="ti${d2 ? " dn" : ""}" onclick="toggleTask(${day},'${t.id}',${t.xp},${!d2})">
            <div class="tck">${d2 ? "✓" : ""}</div>
            <div style="flex:1">
              <div class="tt">${t.title}</div>
              <div class="tm"><span class="tp tp-${t.type}">${t.type}</span><span>⏱ ${t.dur}</span><span>+${t.xp} XP</span></div>
            </div>
          </div>`;
          })
          .join("")}</div>
        <button class="btn-cd" onclick="completeDay()" ${isDayDone ? "disabled" : ""}>
          ${isDayDone ? "✅ Day Complete!" : `✓ Mark Today Complete (+${completeDayReward} XP)`}
        </button>
      </div>
      <div>
        <div class="sh"><div class="st">Daily Note</div></div>
        <div class="card" style="display:flex;flex-direction:column;height:calc(100% - 40px)">
          <textarea id="dnt" placeholder="What did you learn today? What was hard? What clicked?" style="flex:1;background:none;border:none;outline:none;color:var(--text);font-family:var(--body);font-size:12px;resize:none;line-height:1.75;min-height:220px">${S.dailyNotes[day] || ""}</textarea>
          <button class="btn-sd" onclick="saveDailyNote(${day})">SAVE NOTE</button>
        </div>
      </div>
    </div>`;
}
