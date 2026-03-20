import { S, handleNewBadges } from "../state.js";
import { Challenges } from "../api.js";

let challengeData = null;
let fallbackData = false;

export async function vChallenge() {
  setTimeout(loadChallenge, 0);

  return `
    <div style="margin-bottom:24px">
      <div style="font-family:var(--mono);font-size:10px;color:var(--dim);margin-bottom:6px">${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
      <div style="font-family:var(--sans);font-size:22px;font-weight:800;margin-bottom:3px">Daily Challenge</div>
      <div style="font-size:12px;color:var(--muted)">Personalized daily drill · stored permanently · reversible completion</div>
    </div>

    <div id="challenge-container">
      <div class="card" style="text-align:center;padding:40px">
        <div style="font-family:var(--mono);font-size:12px;color:var(--dim)">Loading today's challenge...</div>
      </div>
    </div>

    <div style="margin-top:28px">
      <div class="sh"><div class="st">Challenge History</div></div>
      <div id="challenge-history">
        <div class="card" style="text-align:center;padding:24px">
          <div style="font-family:var(--mono);font-size:11px;color:var(--dim)">Loading history...</div>
        </div>
      </div>
    </div>`;
}

async function loadChallenge() {
  try {
    const { challenge, fallback } = await Challenges.getToday();
    challengeData = challenge;
    fallbackData = !!fallback;
    renderChallenge(challenge, fallbackData);
    loadHistory();
  } catch (err) {
    const container = document.getElementById("challenge-container");
    if (!container) return;
    container.innerHTML = `
      <div class="card" style="text-align:center;padding:40px;color:var(--a4)">
        <div style="font-size:24px;margin-bottom:12px">⚠️</div>
        <div style="font-family:var(--mono);font-size:12px">Failed to load challenge.</div>
      </div>`;
  }
}

function renderChallenge(challenge, fallback) {
  const container = document.getElementById("challenge-container");
  if (!container) return;

  container.innerHTML = `
    <div class="card" style="border-color:${challenge.completed ? "var(--ok)" : "rgba(124,106,247,.4)"}">
      ${
        fallback
          ? `<div style="font-family:var(--mono);font-size:9px;color:var(--a2);margin-bottom:12px;letter-spacing:1px">LOCAL FALLBACK CHALLENGE — persisted because AI generation was unavailable</div>`
          : ""
      }

      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:16px">
        <div>
          <div style="font-family:var(--mono);font-size:10px;color:var(--accent);letter-spacing:1px;margin-bottom:6px">TODAY'S CHALLENGE</div>
          <div style="font-family:var(--sans);font-size:18px;font-weight:800">${escapeHtml(challenge.topic)}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;margin-left:16px">
          <div style="font-family:var(--mono);font-size:20px;font-weight:700;color:var(--a2)">+${challenge.xpReward}</div>
          <div style="font-family:var(--mono);font-size:9px;color:var(--dim)">XP REWARD</div>
        </div>
      </div>

      <div style="background:var(--bg3);border-radius:8px;padding:16px;margin-bottom:16px">
        <div style="font-family:var(--mono);font-size:9px;color:var(--dim);letter-spacing:1px;margin-bottom:8px">CHALLENGE</div>
        <div style="font-size:14px;line-height:1.7;color:var(--text)">${escapeHtml(challenge.prompt)}</div>
      </div>

      <div id="hint-section">
        <button onclick="showHint()" style="background:none;border:1px solid var(--border);color:var(--muted);font-family:var(--mono);font-size:10px;padding:6px 14px;border-radius:6px;cursor:pointer">
          💡 Show Hint
        </button>
      </div>

      <div style="margin-top:20px">
        ${
          challenge.completed
            ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px;background:rgba(74,222,128,.08);border:1px solid var(--ok);border-radius:8px">
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-size:20px">✅</span>
                <div>
                  <div style="font-family:var(--sans);font-size:14px;font-weight:700;color:var(--ok)">Challenge Complete!</div>
                  <div style="font-size:12px;color:var(--muted)">+${challenge.xpReward} XP earned today</div>
                </div>
              </div>
              <button onclick="toggleChallengeCompletion(true)" style="background:none;border:1px solid var(--border);color:var(--muted);font-family:var(--mono);font-size:10px;padding:8px 12px;border-radius:6px;cursor:pointer">
                Undo
              </button>
            </div>`
            : `<button onclick="toggleChallengeCompletion(false)" style="width:100%;padding:14px;background:linear-gradient(135deg,var(--accent),var(--a3));color:white;border:none;border-radius:9px;font-family:var(--sans);font-size:14px;font-weight:700;cursor:pointer">
              ✓ Mark Challenge Complete (+${challenge.xpReward} XP)
            </button>`
        }
      </div>
    </div>`;
}

async function loadHistory() {
  try {
    const { challenges } = await Challenges.history();
    const container = document.getElementById("challenge-history");
    if (!container) return;

    if (!challenges.length) {
      container.innerHTML = `<div class="card" style="text-align:center;padding:24px;color:var(--dim);font-family:var(--mono);font-size:11px">No past challenges yet</div>`;
      return;
    }

    container.innerHTML = `<div class="card" style="padding:0;overflow:hidden">
      ${challenges
        .map(
          (c, i) => `
        <div style="padding:14px 18px;border-bottom:${i < challenges.length - 1 ? "1px solid var(--border)" : "none"};display:flex;align-items:center;gap:12px">
          <div style="font-size:16px">${c.completed ? "✅" : "⬜"}</div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:500">${escapeHtml(c.topic)}</div>
            <div style="font-family:var(--mono);font-size:10px;color:var(--dim);margin-top:2px">${new Date(c.challengeDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${c.source === "fallback" ? "fallback" : "ai"}</div>
          </div>
          <div style="font-family:var(--mono);font-size:10px;color:${c.completed ? "var(--ok)" : "var(--dim)"}">
            ${c.completed ? `+${c.xpReward} XP` : "incomplete"}
          </div>
        </div>`,
        )
        .join("")}
    </div>`;
  } catch (err) {
    console.error("Failed to load history:", err);
  }
}

window.showHint = function () {
  if (!challengeData) return;
  document.getElementById("hint-section").innerHTML = `
    <div style="background:rgba(247,162,106,.08);border:1px solid rgba(247,162,106,.3);border-radius:8px;padding:14px">
      <div style="font-family:var(--mono);font-size:9px;color:var(--a2);letter-spacing:1px;margin-bottom:6px">HINT</div>
      <div style="font-size:13px;color:var(--muted);line-height:1.6">${escapeHtml(challengeData.hint)}</div>
    </div>`;
};

window.toggleChallengeCompletion = async function (undo) {
  try {
    const { challenge, xpEarned, newBadges, progress } = await Challenges.complete(
      undo,
    );
    challengeData = challenge;
    S.xp = progress.xpTotal;
    S.level = progress.level;
    handleNewBadges(newBadges);

    window.__toast?.(
      undo
        ? `Challenge reverted (${xpEarned} XP)`
        : `Challenge complete! +${xpEarned} XP`,
      "🧠",
    );

    renderChallenge(challengeData, fallbackData);
    loadHistory();

    const { renderSidebar } = await import("../router.js");
    renderSidebar(location.hash);
  } catch (err) {
    console.error("toggleChallengeCompletion failed:", err);
    window.__toast?.(err.message || "Challenge update failed", "⚠️");
  }
};

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
