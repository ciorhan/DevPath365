import { S } from "../state.js";
import { PHASES, QUOTES } from "../data.js";
import { dayTasks } from "../tasks.js";

export function vDash() {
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
  const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  const totalT = Object.values(S.completedTasks).flat().length;
  const capPct = Math.min(
    100,
    Math.round((S.completedDays.length / 365) * 100),
  );
  const curI = PHASES.indexOf(phase);

  return `
    <div class="qcard"><div class="qt">"${q[0]}"</div><div class="qa">— ${q[1]}</div></div>
    <div class="ins">
      <div class="ins-t">🤖 On Your Fear of AI</div>
      <div class="ins-b">AI won't replace developers — it replaces developers who don't use AI. By Month 9 you'll be building AI-powered features yourself. The BookIt app <em>uses</em> AI — you're commanding it, not competing with it.</div>
    </div>
    <div class="g4" style="margin-bottom:22px">
      <div class="sc"><div class="sc-lbl">Day</div><div class="sc-val" style="color:var(--accent)">${day}</div><div class="sc-sub">of 365</div></div>
      <div class="sc"><div class="sc-lbl">XP Earned</div><div class="sc-val" style="color:var(--a2)">${S.xp.toLocaleString()}</div><div class="sc-sub">total points</div></div>
      <div class="sc"><div class="sc-lbl">Tasks Done</div><div class="sc-val" style="color:var(--a3)">${totalT}</div><div class="sc-sub">completed</div></div>
      <div class="sc"><div class="sc-lbl">Projects</div><div class="sc-val" style="color:var(--a4)">${S.completedProjects.length}</div><div class="sc-sub">shipped</div></div>
    </div>
    <div class="cap">
      <div class="cap-ico">💈</div>
      <div>
        <div class="cap-t">Capstone: BookIt — Romanian Booking Platform</div>
        <div class="cap-d">A full Fresha/Booksy clone with AI features. Beauty salons, barbershops, CRM, live chat, payments, maps, notifications, AI voice agents.</div>
        <div class="cap-p">${capPct}% complete · Phase ${curI + 1} of ${PHASES.length} in progress</div>
      </div>
    </div>
    <div class="g2" style="margin-bottom:22px">
      <div>
        <div class="sh"><div class="st">This Week</div><span class="bdg">Week ${week}</span></div>
        <div class="card">
          <div style="font-family:var(--mono);font-size:10px;color:var(--accent);margin-bottom:6px">WEEK ${week} — ${wd.title.toUpperCase()}</div>
          <div style="font-size:12px;color:var(--muted);line-height:1.6;margin-bottom:10px">${phase.desc.slice(0, 120)}…</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px">${wd.topics.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
        </div>
      </div>
      <div>
        <div class="sh"><div class="st">Phase Progress</div></div>
        ${PHASES.map((p, i) => {
          const [ws, we] = p.weeks.split("–").map(Number);
          const tot = we - ws + 1;
          const dw = S.completedWeeks.filter((w) => w >= ws && w <= we).length;
          const pct = Math.round((dw / tot) * 100);
          return `<div class="pm${i === curI ? " cur" : ""}">
            <div class="pm-top"><span class="pm-name">P${p.id}: ${p.name.split(" ").slice(0, 2).join(" ")}</span><span class="pm-pct">${pct}%</span></div>
            <div class="pt"><div class="pf" style="width:${pct}%;background:${p.color}"></div></div>
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="sh"><div class="st">Today's Tasks</div><span class="bdg">${done.length} / ${tasks.length} done</span></div>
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
      .join("")}</div>`;
}
