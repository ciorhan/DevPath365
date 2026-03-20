import { PHASES } from "./data.js";

export function dayTasks(day) {
  const week = Math.ceil(day / 7);
  const dow = ((day - 1) % 7) + 1;
  const ph =
    PHASES.find((p) => {
      const [a, b] = p.weeks.split("–").map(Number);
      return week >= a && week <= b;
    }) || PHASES[0];
  const wd = ph.weeks_data.find((w) => w.w === week) || ph.weeks_data[0];
  const isWE = dow >= 6;

  if (isWE)
    return [
      {
        id: `${day}_1`,
        title: `Build: ${wd.project}`,
        type: "build",
        dur: "3h",
        xp: 200,
      },
      {
        id: `${day}_2`,
        title: `Deep dive: ${wd.topics[0]} advanced patterns`,
        type: "learn",
        dur: "2h",
        xp: 100,
      },
      {
        id: `${day}_3`,
        title: "Review & refactor code from the week",
        type: "practice",
        dur: "2h",
        xp: 80,
      },
      {
        id: `${day}_4`,
        title: "Write notes: what did I learn this week?",
        type: "read",
        dur: "1h",
        xp: 50,
      },
      {
        id: `${day}_5`,
        title: "Plan next week + update project tracker",
        type: "read",
        dur: "30min",
        xp: 20,
      },
    ];

  const ti = (dow - 1) % wd.topics.length;
  return [
    {
      id: `${day}_1`,
      title: `Study: ${wd.topics[ti]}`,
      type: "learn",
      dur: "1h",
      xp: 80,
    },
    {
      id: `${day}_2`,
      title: `Read docs: ${wd.topics[(ti + 1) % wd.topics.length]}`,
      type: "read",
      dur: "45min",
      xp: 50,
    },
    {
      id: `${day}_3`,
      title: `Build mini exercise: ${wd.topics[ti]} in practice`,
      type: "build",
      dur: "1h",
      xp: 100,
    },
    {
      id: `${day}_4`,
      title: `Ask Claude: explain ${wd.topics[ti]} from first principles`,
      type: "practice",
      dur: "30min",
      xp: 40,
    },
    {
      id: `${day}_5`,
      title: "Write today's learnings in Notes",
      type: "read",
      dur: "15min",
      xp: 30,
    },
  ];
}
