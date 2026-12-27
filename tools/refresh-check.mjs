// Zero-dependency readiness helper for upcoming Lugano data refreshes (2027+).
// Prints the next milestones from src/calendar.json and the exact verified rebuild/diff checklist.
//
// Run: node tools/refresh-check.mjs [--json]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const asJson = process.argv.includes("--json");

const calendar = readJson("src/calendar.json");
const catalog = readJson("docs/data/agent/catalog.json");
const today = new Date().toISOString().slice(0, 10);

const upcoming = calendar.filter((e) => e.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate));
const checklist = [
  "1. Archive the new official PDF/XLSX unchanged under sources/ and record URL/publisher.",
  "2. Update the affected adapter(s) in src/adapters/ (and multipliers in tools/build-tax.mjs when Consuntivo 2026 lands).",
  "3. Save a copy of the previous docs/data/agent/catalog.json to compare before replacing.",
  "4. Run: npm run all && npm run tax && npm run agent:export",
  "5. Run: node tools/diff.mjs <old-catalog.json> docs/data/agent/catalog.json --json",
  "6. Run: npm run typecheck && npm test && npm run verify && npm run verify:selftest",
  "7. Confirm git status only reflects verified outputs, update README.md/LEGGIMI.md parity, then commit & push.",
];

const payload = {
  checkedOn: today,
  sourcesAsOf: catalog.sourcesAsOf ?? null,
  upcomingCount: upcoming.length,
  nextMilestone: upcoming[0] ?? null,
  upcoming,
  checklist,
};

if (asJson) {
  console.log(JSON.stringify(payload, null, 2));
} else {
  console.log(`Lugano Data Refresh Readiness (checked ${today}, sources as of ${payload.sourcesAsOf ?? "unknown"})`);
  if (payload.nextMilestone) {
    console.log(`Next milestone: ${payload.nextMilestone.window} — ${payload.nextMilestone.title.en}`);
  }
  console.log(`\nUpcoming milestones (${upcoming.length}):`);
  for (const e of upcoming.slice(0, 6)) {
    console.log(`  • ${e.startDate} (${e.datePrecision}): ${e.title.en}`);
  }
  console.log("\nVerified refresh checklist:");
  for (const step of checklist) console.log(`  ${step}`);
}
