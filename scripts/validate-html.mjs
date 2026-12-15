import { readFileSync, existsSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const localAssets = [
  ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1])
].filter((path) => !/^(?:https?:|#|data:|mailto:)/i.test(path));

const missing = localAssets.filter((path) => !existsSync(path));
if (missing.length) {
  console.error("Missing local assets:", missing.join(", "));
  process.exitCode = 1;
} else {
  console.log("All local HTML assets exist.");
}

if (/<style(?:\\s|>)/i.test(html) || /\\sstyle=/i.test(html)) {
  console.error("Keep application styles in css/styles.css, not inline in index.html.");
  process.exitCode = 1;
}
if (/<script(?![^>]*\bsrc=)(?:\s|>)/i.test(html)) {
  console.error("Keep application scripts in external JavaScript files.");
  process.exitCode = 1;
}
