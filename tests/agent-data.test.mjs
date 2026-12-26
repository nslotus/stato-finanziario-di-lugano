// Run: npm test   (node:test, no dependencies)
// Checks the generated agent data contract (docs/data/agent/*, docs/llms.txt)
// and the local explorer CLI (tools/explore.mjs).

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("agent exports match catalog and missing.json counts", () => {
  const catalog = readJson("docs/data/agent/catalog.json");
  const gaps = readJson("docs/data/agent/gaps.json");
  const schema = readJson("docs/data/agent/schema.json");
  const funzioni = readJson("catalog/funzioni.json");
  const stars = readJson("catalog/stars.json");
  const missing = readJson("src/missing.json");
  const perche = readJson("src/perche.json");
  const vincoli = readJson("src/vincoli.json");

  assert.equal(catalog.project, "stato-finanziario-di-lugano");
  assert.equal(catalog.spendingLines2025.items.length, funzioni.lines25.length);
  assert.equal(catalog.indicators.length, stars.stars.length);
  assert.equal(Object.keys(catalog.reasonsForLargeGaps.lines).length, Object.keys(perche.lines).length);
  assert.equal(Object.keys(catalog.mandatedAndConsortiumConstraints.groups).length, Object.keys(vincoli.groups).length);
  assert.equal(gaps.items.length, missing.length);
  assert.ok(schema.$schema.includes("json-schema.org"));
  for (const g of gaps.items) {
    assert.ok(g.slug, `gap #${g.issue} slug`);
    assert.ok(g.missingFields.length > 0, `gap #${g.issue} missingFields`);
    assert.ok(g.foiTemplate.it && g.foiTemplate.en, `gap #${g.issue} bilingual FOI template`);
  }
});

test("spending line gaps equal actual2025 minus budget2025", () => {
  const catalog = readJson("docs/data/agent/catalog.json");
  for (const row of catalog.spendingLines2025.items) {
    const expected = Math.round((row.actual2025 - row.budget2025) * 1e6) / 1e6;
    assert.ok(Math.abs(row.gap2025 - expected) < 1e-5, `line ${row.code} gap mismatch`);
  }
});

test("llms.txt links resolve to existing files in docs/", () => {
  const llms = readText("docs/llms.txt");
  const matches = [...llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(matches.length >= 4, "expected links to data/agent/* and data/tax.json");
  for (const rel of matches) {
    assert.ok(fs.existsSync(path.join(ROOT, "docs", rel)), `missing target docs/${rel}`);
  }
});

test("explorer CLI emits valid JSON for all workflow commands", () => {
  for (const argv of [
    ["tools/explore.mjs", "summary", "--json"],
    ["tools/explore.mjs", "lines", "--over", "--limit", "5", "--json"],
    ["tools/explore.mjs", "contracts", "--json"],
    ["tools/explore.mjs", "investments", "--json"],
    ["tools/explore.mjs", "real-estate", "--json"],
    ["tools/explore.mjs", "business", "--json"],
    ["tools/explore.mjs", "tax", "4000", "--json"],
    ["tools/explore.mjs", "brief", "--limit", "5", "--json"],
    ["tools/explore.mjs", "calendar", "--json"],
    ["tools/explore.mjs", "programs", "--for", "residents", "--json"],
    ["tools/explore.mjs", "gaps", "--issue", "6", "--json"],
  ]) {
    const out = execFileSync(process.execPath, argv, { cwd: ROOT, encoding: "utf8" });
    const parsed = JSON.parse(out);
    assert.ok(parsed && typeof parsed === "object", `${argv.join(" ")} must return JSON object`);
  }
});

test("calendar, programs, diff CLI, and MCP server work end-to-end", () => {
  const cal = readJson("docs/data/agent/calendar.json");
  const ics = readText("docs/calendar.ics");
  const programs = readJson("docs/data/agent/programs.json");
  const srcPrograms = readJson("src/programs.json");

  assert.ok(cal.events.length >= 10, "expected calendar milestones");
  assert.ok(ics.includes("BEGIN:VCALENDAR") && ics.includes("BEGIN:VALARM"), "valid ICS with alarms");
  assert.equal(programs.items.length, srcPrograms.length);

  const diffOut = execFileSync(process.execPath, ["tools/diff.mjs", "docs/data/agent/catalog.json", "--json"], { cwd: ROOT, encoding: "utf8" });
  const diffParsed = JSON.parse(diffOut);
  assert.equal(diffParsed.summary.isIdentical, true);

  const reqs = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } } }),
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "lugano_programs", arguments: {} } }),
    JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "lugano_calendar", arguments: {} } }),
  ].join("\n") + "\n";
  const mcpOut = execFileSync(process.execPath, ["tools/mcp.mjs"], { cwd: ROOT, input: reqs, encoding: "utf8" });
  const msgs = mcpOut.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(msgs.length, 4, "notification produces no reply");
  assert.equal(msgs[1].result.tools.length, 7);
});

test("export script is deterministic (byte-identical re-run)", () => {
  const files = [
    "docs/data/agent/catalog.json",
    "docs/data/agent/gaps.json",
    "docs/data/agent/programs.json",
    "docs/data/agent/calendar.json",
    "docs/data/agent/schema.json",
    "docs/data/agent-ui.js",
    "docs/calendar.ics",
    "docs/llms.txt",
  ];
  const before = files.map((f) => readText(f));
  execFileSync(process.execPath, ["tools/export-agent-data.mjs"], { cwd: ROOT, stdio: "ignore" });
  const after = files.map((f) => readText(f));
  assert.deepEqual(after, before);
});
