import { S } from "../state.js";
import { CHECKPOINTS } from "../data.js";

export function vCheckpoints() {
  return `
    <div class="ins" style="margin-bottom:22px">
      <div class="ins-t">🏁 Why Checkpoints Kill Imposter Syndrome</div>
      <div class="ins-b">Instead of wondering "am I good enough?", you prove it to yourself at the end of each phase. Each checkpoint has concrete, testable criteria. Pass it → you're ready for the next phase.</div>
    </div>
    ${CHECKPOINTS.map((cp) => {
      const passed = S.passedCheckpoints.includes(cp.id);
      return `<div class="cpi">
        <div class="cp-ico">${cp.icon}</div>
        <div class="cpb">
          <div class="cpn">${cp.name}</div>
          <div class="cpd">${cp.desc}</div>
          <div class="cpc">${cp.criteria
            .map(
              (c) => `
            <div class="cpci${passed ? " met" : ""}">
              <div class="cdot"></div>${c}
            </div>`,
            )
            .join("")}
          </div>
          <button class="btn-cp${passed ? " passed" : ""}" onclick="toggleCheckpoint(${cp.id},this)">
            ${passed ? "✓ PASSED" : "Mark as Passed"}
          </button>
        </div>
        <div class="cpm">${cp.month}</div>
      </div>`;
    }).join("")}`;
}
