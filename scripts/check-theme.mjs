#!/usr/bin/env node
/**
 * Offline validator for the TraeCodeTheme OpenIDEA plugin.
 *
 * It mirrors the checks OpenIDEA performs when installing a theme plugin
 * (manifest shape, relative package paths, theme JSON, token names/values and
 * the 512-token limit) and adds this repository's own fidelity/coverage
 * checks. Importable from tests; run directly for a human-readable report.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

export const REQUIRED_SYNTAX = [
  "--syn-keyword",
  "--syn-literal",
  "--syn-string",
  "--syn-number",
  "--syn-comment",
  "--syn-docstring",
  "--syn-function",
  "--syn-function-call",
  "--syn-type",
  "--syn-variable",
  "--syn-param",
  "--syn-property",
  "--syn-constant",
  "--syn-self",
  "--syn-builtin",
  "--syn-namespace",
  "--syn-annotation",
  "--syn-decorator",
  "--syn-tag",
  "--syn-attribute",
  "--syn-punct",
  "--syn-escape",
  "--syn-regexp",
  "--syn-invalid",
  "--syn-link",
  "--syn-markup-heading",
  "--syn-markup-code",
];

export const REQUIRED_EDITOR = [
  "--bg-editor",
  "--bg-editor-gutter",
  "--bg-current-line",
  "--fg-editor",
  "--caret",
  "--fg-line-number",
  "--fg-line-number-current",
  "--bg-editor-selection",
  "--bg-editor-selection-inactive",
  "--border-indent-guide",
  "--border-indent-guide-active",
  "--bg-text-search-result",
  "--bg-matched-brace",
];

/** Tokens put in the UI theme file: only the editor canvas, never IDE chrome. */
export const EDITOR_SURFACE_TOKENS = ["--bg-editor", "--bg-editor-gutter", "--bg-current-line", "--border-gutter"];

const PLUGIN_ID = /^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9][a-z0-9_-]*)*$/;
const ITEM_ID = /^[a-z0-9][a-z0-9._-]*$/;
const TOKEN_NAME = /^--[a-z0-9-]+$/;
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/** Same rules as `is_safe_value` in crates/ide-host/src/plugins/theme.rs. */
export function isSafeValue(value) {
  if (typeof value !== "string") return false;
  const lower = value.toLowerCase();
  return (
    value.trim().length > 0 &&
    value.length <= 256 &&
    !/[;{}<>\\\r\n]/.test(value) &&
    !lower.includes("url(") &&
    !lower.includes("image(") &&
    !lower.includes("@import") &&
    !lower.includes("expression(")
  );
}

function unquote(raw) {
  const value = raw.trim();
  if (value.startsWith('"') && value.endsWith('"')) return JSON.parse(value);
  if (value.startsWith("[") && value.endsWith("]")) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

function parseManifest(text) {
  const lines = text.split(/\r?\n/);
  const top = {};
  const themes = [];
  const screenshots = [];
  let section = "top";
  let current = null;
  for (const original of lines) {
    const line = original.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    if (line === "[[contributes.themes]]") {
      section = "theme";
      current = {};
      themes.push(current);
      continue;
    }
    if (line === "[[screenshots]]") {
      section = "screenshot";
      current = {};
      screenshots.push(current);
      continue;
    }
    if (line.startsWith("[")) {
      section = "other";
      current = null;
      continue;
    }
    const match = /^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/.exec(line);
    if (!match) continue;
    const [, key, raw] = match;
    if ((section === "theme" || section === "screenshot") && current) {
      current[key] = unquote(raw);
    } else if (section === "top") {
      top[key] = unquote(raw);
    }
  }
  return { top, themes, screenshots };
}

export function loadTokenAllowlist(root = ROOT) {
  const file = path.join(root, "scripts", "openidea-tokens.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  return new Set([...data.themeTokens, ...data.highlightTokens]);
}

function packageRelative(root, relative, what, errors) {
  if (typeof relative !== "string" || !relative) {
    errors.push(`${what}: missing path`);
    return null;
  }
  const normalized = relative.replaceAll("\\", "/");
  if (path.isAbsolute(relative) || /^[A-Za-z]:/.test(relative) || normalized.split("/").includes("..")) {
    errors.push(`${what}: "${relative}" must be a relative path inside the plugin`);
    return null;
  }
  const absolute = path.resolve(root, relative);
  const within = path.relative(root, absolute);
  if (within.startsWith("..") || path.isAbsolute(within)) {
    errors.push(`${what}: "${relative}" escapes the package`);
    return null;
  }
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
    errors.push(`${what}: file not found: ${relative}`);
    return null;
  }
  return absolute;
}

/**
 * @param {{root?: string}} options
 * @returns {{errors: string[], manifest: object, themes: Array<object>, contentFiles: string[]}}
 */
export function validatePlugin({ root = ROOT } = {}) {
  const errors = [];
  const manifestFile = path.join(root, "plugin.toml");
  let manifestText = "";
  try {
    manifestText = fs.readFileSync(manifestFile, "utf8");
  } catch {
    return { errors: [`plugin.toml not found in ${root}`], manifest: {}, themes: [], contentFiles: [] };
  }

  const { top, themes: rawThemes, screenshots: rawScreenshots } = parseManifest(manifestText);
  const contentFiles = [];
  for (const key of ["id", "name", "version", "description", "license", "engines.openidea"]) {
    if (!top[key]) errors.push(`plugin.toml: missing ${key}`);
  }
  if (top.id && (!PLUGIN_ID.test(top.id) || top.id.length > 64)) {
    errors.push(`plugin.toml: invalid plugin id "${top.id}" (a-z, 0-9, _ and - in dot-separated parts, max 64)`);
  }
  if (top.version && !SEMVER.test(top.version)) errors.push(`plugin.toml: version "${top.version}" is not semver`);
  if (top["engines.openidea"] && !/^\^1\.\d+(?:\.\d+)?$/.test(top["engines.openidea"])) {
    errors.push(`plugin.toml: engines.openidea "${top["engines.openidea"]}" should be a 1.x range such as "^1.0"`);
  }
  if (/^\s*wasm\s*=/m.test(manifestText)) errors.push("plugin.toml: a theme plugin must be data-only (no wasm)");
  if (/^\s*\[capabilities\]/m.test(manifestText)) errors.push("plugin.toml: a theme plugin must not request capabilities");
  if (/"lastRunVersion"|appearance\.theme/.test(manifestText)) errors.push("plugin.toml: unexpected user settings content");
  const engineMinor = /^\^1\.(\d+)/.exec(top["engines.openidea"] || "")?.[1];
  const supportsApi = (minor) => engineMinor !== undefined && Number(engineMinor) >= minor;

  // Marketplace metadata (all optional on its own; this plugin publishes both).
  const CATEGORIES = ["languages", "themes", "icon-themes", "linters", "vcs", "ai", "frameworks", "tools", "other"];
  if (top.categories !== undefined) {
    if (!Array.isArray(top.categories) || top.categories.length > 3) {
      errors.push("plugin.toml: categories must be an array of at most 3 values");
    } else {
      for (const category of top.categories) {
        if (!CATEGORIES.includes(category)) errors.push(`plugin.toml: unknown category "${category}"`);
      }
    }
  }

  if (top.icon) {
    const iconFile = packageRelative(root, top.icon, "plugin.toml icon", errors);
    if (iconFile) {
      const bytes = fs.readFileSync(iconFile);
      if (!top.icon.toLowerCase().endsWith(".svg")) errors.push("plugin.toml: icon must be an SVG file");
      if (bytes.length > 16 * 1024) errors.push("plugin.toml: icon is larger than 16 KiB");
      const svg = bytes.toString("utf8");
      if (!/<svg[\s>]/i.test(svg)) errors.push("plugin.toml: icon is not an SVG document");
      if (/<script\b|<foreignObject\b|\son[a-z]+\s*=|javascript:/i.test(svg)) {
        errors.push("plugin.toml: icon contains active or unsanitizable SVG content");
      }
      if (/\bhref\s*=\s*["'](?!#)/i.test(svg)) errors.push("plugin.toml: icon must not reference external resources");
      contentFiles.push(top.icon);
    }
    if (!supportsApi(2)) errors.push('plugin.toml: icon requires engines.openidea "^1.2" or newer');
  }
  if (top["icon-dark"]) {
    if (!top.icon) errors.push("plugin.toml: icon-dark requires icon");
    if (packageRelative(root, top["icon-dark"], "plugin.toml icon-dark", errors)) {
      contentFiles.push(top["icon-dark"]);
    }
  }
  if (rawScreenshots.length > 5) errors.push("plugin.toml: at most 5 screenshots are allowed");
  for (const [index, shot] of rawScreenshots.entries()) {
    const label = `plugin.toml screenshots[${index}]`;
    const shotFile = packageRelative(root, shot.path, `${label}.path`, errors);
    if (typeof shot.alt !== "string" || !shot.alt.trim() || [...shot.alt].length > 300) {
      errors.push(`${label}.alt: required, 1-300 characters`);
    }
    if (!shotFile) continue;
    const ext = path.extname(shotFile).toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
      errors.push(`${label}.path: screenshot must be PNG, JPEG or WebP`);
    }
    const bytes = fs.readFileSync(shotFile);
    if (bytes.length > 1024 * 1024) errors.push(`${label}.path: screenshot is larger than 1 MiB`);
    if (ext === ".png" && bytes.length >= 24 && bytes.toString("ascii", 1, 4) === "PNG") {
      const width = bytes.readUInt32BE(16);
      const height = bytes.readUInt32BE(20);
      if (width > 4096 || height > 4096) errors.push(`${label}.path: screenshot exceeds 4096px (${width}x${height})`);
    }
    contentFiles.push(shot.path);
  }
  if (rawScreenshots.length > 0 && !supportsApi(26)) {
    errors.push('plugin.toml: [[screenshots]] requires engines.openidea "^1.26" or newer');
  }

  if (rawThemes.length === 0) errors.push("plugin.toml: no [[contributes.themes]] entries");
  const allowlist = loadTokenAllowlist(root);
  const seen = new Set();
  const themes = [];

  for (const [index, entry] of rawThemes.entries()) {
    const label = entry.path || `themes[${index}]`;
    const themeFile = packageRelative(root, entry.path, `plugin.toml ${label}`, errors);
    if (themeFile) contentFiles.push(entry.path);
    if (entry["editor-scheme"]) packageRelative(root, entry["editor-scheme"], `plugin.toml ${label} editor-scheme`, errors);
    if (entry["editor-scheme"]) contentFiles.push(entry["editor-scheme"]);
    if (!themeFile) continue;

    let theme;
    try {
      theme = JSON.parse(fs.readFileSync(themeFile, "utf8"));
    } catch (error) {
      errors.push(`${entry.path}: invalid JSON: ${error.message}`);
      continue;
    }
    if (typeof theme !== "object" || theme === null || Array.isArray(theme)) {
      errors.push(`${entry.path}: the theme must be a JSON object`);
      continue;
    }
    if (!theme.id || typeof theme.id !== "string" || !ITEM_ID.test(theme.id) || theme.id.length > 64) {
      errors.push(`${entry.path}: invalid theme id "${theme.id}"`);
    } else if (seen.has(theme.id)) {
      errors.push(`${entry.path}: duplicate theme id "${theme.id}"`);
    } else {
      seen.add(theme.id);
    }
    if (!theme.name || !theme.name.trim()) errors.push(`${entry.path}: name must not be empty`);
    if (!["dark", "light"].includes(theme.kind)) errors.push(`${entry.path}: kind must be "dark" or "light"`);
    if (!theme.tokens || typeof theme.tokens !== "object" || Array.isArray(theme.tokens)) {
      errors.push(`${entry.path}: tokens must be an object`);
      continue;
    }
    for (const extra of Object.keys(theme).filter((key) => !["id", "name", "kind", "tokens"].includes(key))) {
      errors.push(`${entry.path}: unsupported theme field "${extra}" in this code-only theme`);
    }

    const ownTokens = { ...theme.tokens };
    const themeOnly = Object.keys(ownTokens).sort();
    for (const token of themeOnly) {
      if (!EDITOR_SURFACE_TOKENS.includes(token)) {
        errors.push(`${entry.path}: "${token}" is not an editor-surface token; this theme must leave OpenIDEA UI chrome untouched`);
      }
    }

    let merged = { ...ownTokens };
    if (entry["editor-scheme"]) {
      const schemeFile = path.resolve(root, entry["editor-scheme"]);
      if (fs.existsSync(schemeFile)) {
        let scheme;
        try {
          scheme = JSON.parse(fs.readFileSync(schemeFile, "utf8"));
        } catch (error) {
          errors.push(`${entry["editor-scheme"]}: invalid JSON: ${error.message}`);
        }
        if (scheme) {
          if (!scheme.tokens || typeof scheme.tokens !== "object" || Array.isArray(scheme.tokens)) {
            errors.push(`${entry["editor-scheme"]}: tokens must be an object`);
          } else {
            for (const key of Object.keys(scheme).filter((name) => !["name", "tokens"].includes(name))) {
              errors.push(`${entry["editor-scheme"]}: unsupported editor-scheme field "${key}"`);
            }
            if (scheme.name !== theme.name) {
              errors.push(`${entry["editor-scheme"]}: name "${scheme.name}" must match theme name "${theme.name}"`);
            }
            merged = { ...merged, ...scheme.tokens };
          }
        }
      }
    }

    const allNames = Object.keys(merged);
    if (allNames.length > 512) errors.push(`${label}: too many merged tokens (${allNames.length}; max 512)`);
    for (const [name, value] of Object.entries(merged)) {
      if (name.length <= 2 || name.length > 64 || !TOKEN_NAME.test(name)) {
        errors.push(`${label}: invalid token name "${name}"`);
      } else if (!allowlist.has(name)) {
        errors.push(`${label}: unknown token "${name}" (not in the OpenIDEA 0.1.63 token/allowlist snapshot)`);
      }
      if (!isSafeValue(value)) errors.push(`${label}: token ${name} has an unsupported value ${JSON.stringify(value)}`);
    }
    for (const token of [...REQUIRED_SYNTAX, ...REQUIRED_EDITOR]) {
      if (!(token in merged)) errors.push(`${label}: missing required token ${token}`);
    }
    if (merged["--syn-comment-style"] !== "normal") errors.push(`${label}: --syn-comment-style should be normal (Trae has upright comments)`);
    for (const token of ["--syn-comment-italic", "--syn-doc-comment-italic", "--syn-constant-italic", "--syn-function-italic", "--syn-docstring-italic"]) {
      if (merged[token] !== "normal") errors.push(`${label}: ${token} should be normal so OpenIDEA's built-in italics do not leak into the Trae palette`);
    }

    themes.push({ entry, theme, merged, ownTokens });
  }

  return {
    errors,
    manifest: { ...top, screenshots: rawScreenshots, themes: rawThemes },
    themes,
    contentFiles: [...new Set(contentFiles)].sort(),
  };
}

// ---------------------------------------------------------------------------
// Colour helpers (WCAG 2.x)
// ---------------------------------------------------------------------------

export function parseHex(color) {
  let hex = String(color).trim();
  if (!/^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?$/.test(hex)) return null;
  hex = hex.slice(1);
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
    a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
  };
}

export function composite(fg, bg) {
  const top = typeof fg === "string" ? parseHex(fg) : fg;
  const bottom = typeof bg === "string" ? parseHex(bg) : bg;
  if (!top || !bottom) throw new Error("composite() needs hex colours");
  const alpha = top.a + bottom.a * (1 - top.a);
  const channel = (key) => (top[key] * top.a + bottom[key] * bottom.a * (1 - top.a)) / alpha;
  return { r: channel("r"), g: channel("g"), b: channel("b"), a: alpha };
}

export function luminance(color) {
  const c = typeof color === "string" ? parseHex(color) : color;
  if (!c) throw new Error(`not a hex colour: ${color}`);
  const linear = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const STYLE_SUFFIX = /-(?:style|italic|bold|effect|effect-thickness|bg)$/;
const SOFT_SYNTAX = new Set([
  "--syn-comment",
  "--syn-doc-comment",
  "--syn-doc-comment-tag-value",
  "--syn-doc-markup",
  "--syn-todo",
  "--syn-invalid",
  "--syn-inline-value",
]);

export function contrastReport(merged) {
  const bg = parseHex(merged["--bg-editor"] ?? "#000000");
  if (!bg || bg.a !== 1) throw new Error("--bg-editor must be an opaque hex colour");
  const line = composite(merged["--bg-current-line"], bg);
  const selection = composite(merged["--bg-editor-selection"], bg);
  const failures = [];
  const tested = [];
  for (const [token, value] of Object.entries(merged)) {
    if (!token.startsWith("--syn-") || STYLE_SUFFIX.test(token)) continue;
    if (token.startsWith("--syn-rainbow-") || token.startsWith("--syn-bracket-")) continue;
    const fg = parseHex(value);
    if (!fg) continue;
    const solid = fg.a < 1 ? composite(fg, bg) : fg;
    const row = {
      token,
      value,
      bg: contrastRatio(solid, bg),
      line: contrastRatio(solid, line),
      selection: contrastRatio(solid, selection),
      soft: SOFT_SYNTAX.has(token),
    };
    tested.push(row);
    if (row.bg < 4.5 || row.line < 4.5) failures.push(row);
  }
  return { bg: merged["--bg-editor"], line: merged["--bg-current-line"], tested, failures };
}

// ---------------------------------------------------------------------------
// CLI report
// ---------------------------------------------------------------------------

export function humanReport({ errors, manifest, themes }) {
  const out = [];
  out.push("TraeCodeTheme · OpenIDEA plugin check");
  out.push("=".repeat(48));
  if (!errors.length) {
    out.push(`OK  manifest ${manifest.id}@${manifest.version} · engines.openidea ${manifest["engines.openidea"]}`);
  }
  for (const { entry, theme, merged } of themes) {
    const syntaxCount = Object.keys(merged).filter((key) => key.startsWith("--syn-")).length;
    out.push(`OK  ${theme.name} [${theme.id}/${theme.kind}] · ${Object.keys(merged).length} merged tokens · ${syntaxCount} syntax`);
    const report = contrastReport(merged);
    const hard = report.failures.filter((row) => !row.soft);
    const soft = report.failures.filter((row) => row.soft);
    out.push(
      `    contrast on ${report.bg}: ${report.tested.length} syntax colours tested; ` +
        `${hard.length} main below 4.5:1, ${soft.length} soft below 4.5:1 (incl. current-line variant)`,
    );
    for (const row of report.failures) {
      out.push(
        `      ${row.soft ? "soft" : "main"} ${row.token.padEnd(30)} ${row.value.padEnd(9)} bg ${row.bg.toFixed(2)} · line ${row.line.toFixed(2)}`,
      );
    }
  }
  if (errors.length) {
    out.push("");
    out.push(`FAILED with ${errors.length} error(s):`);
    for (const error of errors) out.push(`  - ${error}`);
  } else {
    out.push("");
    out.push("PASS  structure, token allowlist, safe values, required syntax/editor coverage, palette style rules.");
  }
  return out.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = validatePlugin();
  console.log(humanReport(result));
  process.exitCode = result.errors.length ? 1 : 0;
}
