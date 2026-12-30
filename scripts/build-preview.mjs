#!/usr/bin/env node
/**
 * Builds preview/index.html — a self-contained, offline illustration of the
 * theme on example files. It reads the real plugin JSON, so its colours stay
 * in sync with the installable theme. It is NOT a screenshot of OpenIDEA.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validatePlugin } from "./check-theme.mjs";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const { errors, themes } = validatePlugin({ root });
if (errors.length) {
  console.error("Cannot build preview: plugin validation failed.");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const template = fs.readFileSync(path.join(root, "scripts", "preview-template.html"), "utf8");
const contentFile = path.join(root, "preview", "content.json");
if (!fs.existsSync(contentFile)) {
  console.error("preview/content.json is missing. Generate it with scripts/tokenize_preview.py first.");
  process.exit(1);
}
const content = JSON.parse(fs.readFileSync(contentFile, "utf8"));
const palette = Object.fromEntries(
  themes.map(({ theme, merged }) => [
    theme.id,
    {
      name: theme.name,
      kind: theme.kind,
      tokens: merged,
    },
  ]),
);

function js(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c").replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
}

const html = template
  .replace("__THEMES_JSON__", js(palette))
  .replace("__CONTENT_JSON__", js(content));
const out = path.join(root, "preview", "index.html");
fs.writeFileSync(out, html, "utf8");
console.log(`Built ${path.relative(root, out)} (${html.length} bytes) from ${themes.length} themes and ${content.length} examples.`);
console.log("Open it in a browser; add ?theme=trae-light or ?file=python to preselect a view.");
