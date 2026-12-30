import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  ROOT,
  contrastRatio,
  contrastReport,
  isSafeValue,
  parseHex,
  validatePlugin,
} from "../scripts/check-theme.mjs";

const result = validatePlugin();
const byId = Object.fromEntries(result.themes.map((theme) => [theme.theme.id, theme]));

test("the plugin passes the offline OpenIDEA validator", () => {
  assert.deepEqual(result.errors, []);
  assert.equal(result.manifest.id, "wangbz73.trae-code-theme");
  assert.equal(result.manifest.version, "1.0.0");
  assert.equal(result.manifest["engines.openidea"], "^1.26");
  assert.equal(result.themes.length, 2);
});

test("marketplace metadata is complete and packaged", () => {
  assert.deepEqual(result.manifest.categories, ["themes"]);
  assert.equal(result.manifest.icon, "assets/icon.svg");
  assert.equal(result.manifest.screenshots.length, 2);
  assert.deepEqual(
    result.manifest.screenshots.map((shot) => shot.path),
    ["screenshots/openidea-deep-blue-verified.png", "screenshots/openidea-light-verified.png"],
  );
  for (const shot of result.manifest.screenshots) {
    assert.ok(shot.alt.length > 20 && shot.alt.length <= 300);
  }
  assert.ok(result.contentFiles.includes("plugin.toml") === false, "manifest is hashed separately by the packager");
  for (const file of [
    "themes/trae-deep-blue.theme.json",
    "themes/trae-deep-blue.scheme.json",
    "themes/trae-light.theme.json",
    "themes/trae-light.scheme.json",
    "assets/icon.svg",
    "screenshots/openidea-deep-blue-verified.png",
    "screenshots/openidea-light-verified.png",
  ]) {
    assert.ok(result.contentFiles.includes(file), `${file} must be in the signed package`);
  }
  const icon = fs.readFileSync(path.join(ROOT, "assets/icon.svg"), "utf8");
  assert.ok(Buffer.byteLength(icon) <= 16 * 1024);
  assert.doesNotMatch(icon, /<script|<foreignObject|\son[a-z]+\s*=|javascript:/i);
});

test("both theme ids, names and kinds are registered", () => {
  assert.deepEqual(
    result.themes.map(({ theme }) => ({ id: theme.id, name: theme.name, kind: theme.kind })),
    [
      { id: "trae-deep-blue", name: "TraeCodeTheme · Deep Blue", kind: "dark" },
      { id: "trae-light", name: "TraeCodeTheme · Light", kind: "light" },
    ],
  );
});

test("UI chrome stays on OpenIDEA's Islands base; only editor surfaces and syntax are themed", () => {
  const chromeTokens = [
    "--bg-app",
    "--bg-elev",
    "--bg-island",
    "--bg-frame",
    "--bg-popup",
    "--bg-input",
    "--bg-selected",
    "--bg-tree-selected",
    "--bg-tab-selected",
    "--accent",
    "--link",
    "--fg",
    "--fg-secondary",
    "--fg-muted",
    "--border",
    "--border-strong",
    "--scrollbar-thumb",
  ];
  const editorOnly = new Set([
    "--bg-editor",
    "--bg-editor-gutter",
    "--bg-current-line",
    "--border-gutter",
    "--fg-editor",
    "--caret",
    "--fg-line-number",
    "--fg-line-number-current",
    "--bg-editor-selection",
    "--bg-editor-selection-inactive",
    "--fg-editor-selection",
    "--border-indent-guide",
    "--border-indent-guide-active",
    "--bg-text-search-result",
    "--bg-text-search-result-current",
    "--bg-matched-brace",
    "--matched-brace-weight",
    "--bg-identifier-under-caret",
    "--bg-identifier-under-caret-write",
    "--fg-identifier-under-caret",
    "--fg-identifier-under-caret-write",
    "--fg-unused",
    "--fg-inlay",
    "--wave-error",
    "--wave-warning",
    "--editor-error-decoration",
    "--editor-warning-decoration",
    "--editor-warning-background",
    "--diff-inserted",
    "--diff-deleted",
  ]);
  for (const { theme, ownTokens, merged } of result.themes) {
    for (const token of chromeTokens) assert.equal(token in merged, false, `${theme.id} must not redefine UI token ${token}`);
    assert.deepEqual(Object.keys(ownTokens).sort(), ["--bg-current-line", "--bg-editor", "--bg-editor-gutter", "--border-gutter"]);
    for (const token of Object.keys(merged)) {
      assert.ok(token.startsWith("--syn-") || editorOnly.has(token), `${theme.id}: unexpected non-syntax token ${token}`);
    }
  }
});

test("Deep Blue reproduces Trae's core syntax palette", () => {
  const { merged } = byId["trae-deep-blue"];
  const expected = {
    "--syn-keyword": "#B38CFF",
    "--syn-literal": "#80BBFF",
    "--syn-string": "#82D99F",
    "--syn-escape": "#80BBFF",
    "--syn-regexp": "#82D99F",
    "--syn-number": "#F48CCA",
    "--syn-function": "#F29D79",
    "--syn-function-call": "#F29D79",
    "--syn-type": "#81CFE0",
    "--syn-namespace": "#81CFE0",
    "--syn-variable": "#DED47E",
    "--syn-param": "#DED47E",
    "--syn-property": "#E0E3EE",
    "--syn-constant": "#80BBFF",
    "--syn-self": "#DED47E",
    "--syn-comment": "#737780",
    "--syn-doc-comment": "#737780",
    "--syn-annotation": "#81CFE0",
    "--syn-decorator": "#F29D79",
    "--syn-tag": "#F2858C",
    "--syn-attribute": "#DED47E",
    "--syn-punct": "#D5D8E0",
    "--syn-invalid": "#CC4B53",
    "--syn-markup-heading": "#80BBFF",
    "--syn-markup-code": "#82D99F",
    "--syn-builtin": "#DED47E",
    "--syn-builtin-type": "#81CFE0",
    "--syn-builtin-function": "#F29D79",
    "--syn-python-builtin": "#F29D79",
  };
  for (const [token, value] of Object.entries(expected)) assert.equal(merged[token], value, token);

  // Editor canvas and interaction colours traced to dark_blue.json / dark_vs.json.
  const editor = {
    "--bg-editor": "#181D27",
    "--bg-editor-gutter": "#181D27",
    "--fg-editor": "#D1D3DB",
    "--caret": "#FFFFFF",
    "--bg-current-line": "#282B3A",
    "--bg-editor-selection": "#3579FF47",
    "--bg-editor-selection-inactive": "#3A3D41",
    "--fg-line-number": "#979AA4",
    "--fg-line-number-current": "#E0E3EE",
    "--border-indent-guide": "#B0C0F414",
    "--border-indent-guide-active": "#B0C0F42E",
    "--bg-text-search-result": "#DADDE552",
    "--bg-text-search-result-current": "#515C6A",
    "--bg-matched-brace": "#D5D8E03D",
    "--border-gutter": "transparent",
    "--diff-inserted": "#00A56E47",
    "--diff-deleted": "#D02A2347",
    "--wave-error": "#F14C4C",
    "--wave-warning": "#CCA700",
  };
  for (const [token, value] of Object.entries(editor)) assert.equal(merged[token], value, token);
});

test("Light reproduces Trae Light's core syntax palette", () => {
  const { merged } = byId["trae-light"];
  const expected = {
    "--syn-keyword": "#5F36B2",
    "--syn-literal": "#175CE6",
    "--syn-string": "#4DA621",
    "--syn-escape": "#175CE6",
    "--syn-regexp": "#4DA621",
    "--syn-number": "#E54595",
    "--syn-function": "#4078F2",
    "--syn-function-call": "#4078F2",
    "--syn-type": "#B15EF2",
    "--syn-namespace": "#B15EF2",
    "--syn-variable": "#C99100",
    "--syn-param": "#C99100",
    "--syn-property": "#17181A",
    "--syn-constant": "#986801",
    "--syn-self": "#C99100",
    "--syn-comment": "#8393A3",
    "--syn-doc-comment": "#8393A3",
    "--syn-annotation": "#B15EF2",
    "--syn-decorator": "#4078F2",
    "--syn-tag": "#E24864",
    "--syn-attribute": "#17181A",
    "--syn-punct": "#000000",
    "--syn-invalid": "#CD3131",
    "--syn-markup-heading": "#175CE6",
    "--syn-markup-code": "#4DA621",
    "--syn-builtin": "#C99100",
    "--syn-builtin-type": "#B15EF2",
    "--syn-builtin-function": "#4078F2",
    "--syn-python-builtin": "#4078F2",
  };
  for (const [token, value] of Object.entries(expected)) assert.equal(merged[token], value, token);

  const editor = {
    "--bg-editor": "#FFFFFF",
    "--bg-editor-gutter": "#FFFFFF",
    "--fg-editor": "#31353A",
    "--caret": "#000000",
    "--bg-current-line": "#72767B14",
    "--bg-editor-selection": "#2F74FF2E",
    "--bg-editor-selection-inactive": "#E5EBF1",
    "--fg-line-number": "#72767B",
    "--fg-line-number-current": "#111214",
    "--border-indent-guide": "#4D6B9917",
    "--border-indent-guide-active": "#4D6B995C",
    "--bg-matched-brace": "#72767B3D",
    "--diff-inserted": "#40B08B1F",
    "--diff-deleted": "#E8463A1F",
    "--wave-error": "#E51400",
    "--wave-warning": "#BF8803",
  };
  for (const [token, value] of Object.entries(editor)) assert.equal(merged[token], value, token);
});

test("Trae is upright: no accidental CSS italics from OpenIDEA scheme defaults", () => {
  for (const { merged } of result.themes) {
    for (const token of [
      "--syn-comment-style",
      "--syn-comment-italic",
      "--syn-doc-comment-italic",
      "--syn-docstring-italic",
      "--syn-constant-italic",
      "--syn-function-italic",
    ]) {
      assert.equal(merged[token], "normal", token);
    }
  }
});

test("Deep Blue has no main syntax colour below WCAG AA; its three upstream soft failures are documented", () => {
  const report = contrastReport(byId["trae-deep-blue"].merged);
  assert.deepEqual(
    report.failures.filter((row) => !row.soft).map((row) => row.token),
    [],
  );
  assert.deepEqual(report.failures.map((row) => row.token).sort(), [
    "--syn-comment",
    "--syn-doc-comment",
    "--syn-doc-comment-tag-value",
    "--syn-doc-markup",
    "--syn-invalid",
    "--syn-todo",
  ]);
  for (const { token, value } of report.failures) {
    assert.ok(["--syn-comment", "--syn-doc-comment", "--syn-doc-comment-tag-value", "--syn-doc-markup", "--syn-todo"].includes(token) ? value === "#737780" : value === "#CC4B53");
  }
  assert.ok(contrastRatio(report.bg, report.bg) === 1);
});

test("Trae Light is kept faithful; every low-contrast token belongs to the upstream caveat set", () => {
  const report = contrastReport(byId["trae-light"].merged);
  const upstreamLow = new Set(["#C99100", "#4DA621", "#E54595", "#B15EF2", "#4078F2", "#986801", "#8393A3", "#E24864", "#969696"]);
  assert.ok(report.failures.length >= 30, "expected the known Trae Light low-contrast set");
  for (const row of report.failures) {
    assert.ok(upstreamLow.has(row.value), `${row.token} ${row.value} is unexpectedly low-contrast`);
  }
  // The caveat is real and must stay visible in the README.
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  assert.match(readme, /对比度|contrast|WCAG/i);
});

test("WCAG helpers and value-safety rules behave correctly", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#181D27", "#181D27"), 1);
  assert.ok(Math.abs(contrastRatio("#80BBFF", "#181D27") - 8.42) < 0.02);
  assert.equal(parseHex("#fff").a, 1);
  assert.equal(parseHex("#3579FF47").a, 0x47 / 255);
  assert.equal(isSafeValue("underline wavy #F14C4C"), true);
  assert.equal(isSafeValue("var(--syn-keyword)"), true);
  assert.equal(isSafeValue("#fff; background:url(https://x)"), false);
  assert.equal(isSafeValue("url(https://x)"), false);
  assert.equal(isSafeValue("expression(1)"), false);
  assert.equal(isSafeValue(" "), false);
});
