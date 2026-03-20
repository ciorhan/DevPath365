import { RESOURCES } from "../data.js";

export function vResources() {
  return RESOURCES.map(
    (cat) => `
    <div style="margin-bottom:24px">
      <div class="sh" style="margin-bottom:10px"><div class="st">${cat.cat}</div></div>
      ${cat.items
        .map(
          (item) => `
        <div class="ri" onclick="${item.url ? `window.open('${item.url}','_blank')` : ""}">
          <div class="ric">${item.icon}</div>
          <div style="flex:1">
            <div class="rn">${item.name}</div>
            <div class="rt">${item.type}</div>
          </div>
          <div class="rfr ${item.free ? "free" : "paid"}">${item.free ? "✓ FREE" : "💳 PAID"}</div>
        </div>`,
        )
        .join("")}
    </div>`,
  ).join("");
}
