import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const outputPath = fileURLToPath(new URL("../js/runtime-config.js", import.meta.url));

const apiBaseUrl = process.env.API_BASE_URL || "";

const contents = `window.__API_BASE__ = ${JSON.stringify(apiBaseUrl)};\n`;

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, contents, "utf8");

console.log(
  `Generated runtime config in ${outputPath} with API_BASE_URL=${apiBaseUrl || "(empty)"}`,
);
