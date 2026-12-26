// Zero-dependency year-over-year / snapshot diff tool for two catalog.json files.
// Reads local JSON files only — no network, no writes, strictly read-only.
//
// Usage:
//   node tools/diff.mjs <base.json> <target.json> [--min-delta <mioChf>] [--limit <N>] [--json]
//   node tools/diff.mjs <catalog.json>             (self-test: compares file against itself)
//
// Examples:
//   node tools/diff.mjs docs/data/agent/catalog.json docs/data/agent/catalog.json
//   node tools/diff.mjs snapshots/2025-catalog.json docs/data/agent/catalog.json --min-delta 0.5 --limit 15
//   node tools/diff.mjs snapshots/2025-catalog.json docs/data/agent/catalog.json --json

import fs from "node:fs";
import path from "node:path";

const EPS = 1e-9;

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const getOpt = (name, fallback = null) => {
  const idx = args.indexOf(`--${name}`);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
};

const showHelp = () => {
  console.log(`Stato finanziario di Lugano — Catalog Snapshot Diff Tool

Usage:
  node tools/diff.mjs <base.json> <target.json> [--min-delta <mioChf>] [--limit <N>] [--json]
  node tools/diff.mjs <catalog.json>             Compare a file against itself (0 changes)

Options:
  --min-delta <mioChf>  Only show spending-line changes with max |delta| >= threshold (default: 0)
  --limit <N>           Maximum rows to print per table section (default: 20, 0 = all)
  --json                Output structured JSON instead of tables
  -h, --help            Show this help message`);
};

if (args.length === 0 || hasFlag("help") || args.includes("-h")) {
  showHelp();
  process.exit(0);
}

const valuedOpts = new Set(["--min-delta", "--limit"]);
const positionals = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (valuedOpts.has(a)) {
    i++;
    continue;
  }
  if (a.startsWith("-")) continue;
  positionals.push(a);
}

if (positionals.length < 1 || positionals.length > 2) {
  console.error("Error: expected 1 or 2 catalog JSON file paths.");
  showHelp();
  process.exit(1);
}

const basePath = path.resolve(positionals[0]);
const targetPath = path.resolve(positionals[1] ?? positionals[0]);
const minDeltaRaw = getOpt("min-delta", "0");
const minDelta = Number(minDeltaRaw);
if (!Number.isFinite(minDelta) || minDelta < 0) {
  console.error(`Error: invalid --min-delta value "${minDeltaRaw}". Must be a non-negative number.`);
  process.exit(1);
}

const limitRaw = getOpt("limit", "20");
const limit = Number(limitRaw);
if (!Number.isFinite(limit) || limit < 0) {
  console.error(`Error: invalid --limit value "${limitRaw}". Must be a non-negative number.`);
  process.exit(1);
}

const asJson = hasFlag("json");

const readJson = (filePath) => {
  if (!fs.existsSync(filePath)) {
    console.error(`Error: file not found: ${filePath}`);
    process.exit(1);
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    console.error(`Error: failed to parse JSON from ${filePath}: ${err.message}`);
    process.exit(1);
  }
};

const pickText = (v) => (typeof v === "string" ? v : v && typeof v === "object" ? v.en || v.it || "" : "");

const fmtNum = (v, d = 2) => {
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  const sign = v < 0 ? "−" : "";
  const abs = Math.abs(v).toFixed(d);
  const [i, f] = abs.split(".");
  return `${sign}${i.replace(/\B(?=(\d{3})+(?!\d))/g, "'")}${f ? `.${f}` : ""}`;
};

const fmtSigned = (v, d = 2) => {
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  if (Math.abs(v) < EPS) return (0).toFixed(d);
  const sign = v > 0 ? "+" : "−";
  const abs = Math.abs(v).toFixed(d);
  const [i, f] = abs.split(".");
  return `${sign}${i.replace(/\B(?=(\d{3})+(?!\d))/g, "'")}${f ? `.${f}` : ""}`;
};

const printTable = (headers, rows) => {
  if (rows.length === 0) return;
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i] ?? "").length)));
  const fmtRow = (r) => r.map((c, i) => String(c ?? "").padEnd(widths[i])).join("  ");
  console.log(fmtRow(headers));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const r of rows) console.log(fmtRow(r));
};

const extractLines = (catalog) => {
  const key = Object.keys(catalog).find((k) => /^spendingLines(\d{4})?$/.test(k));
  const section = key ? catalog[key] : null;
  const items = Array.isArray(section) ? section : Array.isArray(section?.items) ? section.items : [];
  const keyYear = key && /\d{4}/.exec(key)?.[0] ? Number(/\d{4}/.exec(key)[0]) : null;

  const findNumeric = (row, prefix) => {
    if (typeof row[prefix] === "number") return row[prefix];
    const matchKey = Object.keys(row).find((k) => k.startsWith(prefix) && typeof row[k] === "number");
    return matchKey ? row[matchKey] : null;
  };

  const normalized = items.map((row) => {
    const budget = findNumeric(row, "budget");
    const actual = findNumeric(row, "actual");
    const gap = findNumeric(row, "gap") ?? (budget !== null && actual !== null ? actual - budget : null);
    const revenueBudget = findNumeric(row, "revenueBudget");
    const revenueActual = findNumeric(row, "revenueActual");
    return {
      code: String(row.code),
      sectorCode: row.sectorCode ?? String(row.code).slice(0, 1),
      label: pickText(row.label),
      unit: row.unit ?? catalog.defaultUnit ?? "mio CHF",
      year: row.year ?? keyYear,
      budget,
      actual,
      gap,
      revenueBudget,
      revenueActual,
      sourcePages: row.sourcePages ?? null,
    };
  });

  return {
    key: key ?? null,
    year: keyYear ?? normalized[0]?.year ?? null,
    source: section?.source ?? null,
    items: normalized,
  };
};

const extractIndicators = (catalog) => {
  const list = Array.isArray(catalog.indicators)
    ? catalog.indicators
    : Array.isArray(catalog.indicators?.items)
      ? catalog.indicators.items
      : [];
  return list.map((ind) => ({
    id: String(ind.id),
    constellation: ind.constellation ?? null,
    label: pickText(ind.label),
    value: typeof ind.value === "number" ? ind.value : null,
    rawValue: ind.value,
    unit: ind.unit ?? null,
    year: ind.year ?? null,
    area: ind.area ?? null,
    kind: ind.kind ?? null,
    source: ind.source ?? null,
  }));
};

const numChanged = (a, b) => {
  if (a === null && b === null) return false;
  if (a === null || b === null) return true;
  return Math.abs(b - a) > EPS;
};

const diffNum = (a, b) => (a === null || b === null ? null : b - a);

const formatSourceBrief = (source) => {
  if (!source) return "—";
  const arr = Array.isArray(source) ? source : [source];
  const parts = arr
    .map((s) => {
      if (typeof s === "string") return s;
      const pub = s.publisher || s.title || s.file || "";
      const loc = s.locator || s.ref || "";
      return loc ? `${pub} (${loc})` : pub;
    })
    .filter(Boolean);
  return parts.length > 0 ? parts.join("; ") : "—";
};

const base = readJson(basePath);
const target = readJson(targetPath);

const baseLines = extractLines(base);
const targetLines = extractLines(target);
const baseLineMap = new Map(baseLines.items.map((l) => [l.code, l]));
const targetLineMap = new Map(targetLines.items.map((l) => [l.code, l]));

const addedLines = [];
const removedLines = [];
const changedLinesAll = [];

for (const [code, t] of targetLineMap) {
  if (!baseLineMap.has(code)) {
    addedLines.push(t);
  } else {
    const b = baseLineMap.get(code);
    const deltaBudget = diffNum(b.budget, t.budget);
    const deltaActual = diffNum(b.actual, t.actual);
    const deltaGap = diffNum(b.gap, t.gap);
    const deltaRevActual = diffNum(b.revenueActual, t.revenueActual);
    const hasChange =
      numChanged(b.budget, t.budget) ||
      numChanged(b.actual, t.actual) ||
      numChanged(b.gap, t.gap) ||
      numChanged(b.revenueActual, t.revenueActual) ||
      b.label !== t.label;

    if (hasChange) {
      const maxAbsDelta = Math.max(
        Math.abs(deltaBudget ?? 0),
        Math.abs(deltaActual ?? 0),
        Math.abs(deltaGap ?? 0),
        Math.abs(deltaRevActual ?? 0)
      );
      changedLinesAll.push({
        code,
        sectorCode: t.sectorCode,
        label: t.label,
        baseLabel: b.label !== t.label ? b.label : undefined,
        unit: t.unit,
        baseBudget: b.budget,
        targetBudget: t.budget,
        deltaBudget,
        baseActual: b.actual,
        targetActual: t.actual,
        deltaActual,
        baseGap: b.gap,
        targetGap: t.gap,
        deltaGap,
        baseRevenueActual: b.revenueActual,
        targetRevenueActual: t.revenueActual,
        deltaRevenueActual: deltaRevActual,
        maxAbsDelta,
        baseSourcePages: b.sourcePages,
        targetSourcePages: t.sourcePages,
      });
    }
  }
}

for (const [code, b] of baseLineMap) {
  if (!targetLineMap.has(code)) removedLines.push(b);
}

addedLines.sort((a, b) => a.code.localeCompare(b.code));
removedLines.sort((a, b) => a.code.localeCompare(b.code));
changedLinesAll.sort((a, b) => b.maxAbsDelta - a.maxAbsDelta || a.code.localeCompare(b.code));

const filteredChangedLines = changedLinesAll.filter((l) => l.maxAbsDelta >= minDelta || l.baseLabel !== undefined);
const shownChangedLines = limit > 0 ? filteredChangedLines.slice(0, limit) : filteredChangedLines;

const baseInds = extractIndicators(base);
const targetInds = extractIndicators(target);
const baseIndMap = new Map(baseInds.map((i) => [i.id, i]));
const targetIndMap = new Map(targetInds.map((i) => [i.id, i]));

const addedIndicators = [];
const removedIndicators = [];
const changedIndicatorsAll = [];

for (const [id, t] of targetIndMap) {
  if (!baseIndMap.has(id)) {
    addedIndicators.push(t);
  } else {
    const b = baseIndMap.get(id);
    const valChanged =
      b.value !== null && t.value !== null ? numChanged(b.value, t.value) : JSON.stringify(b.rawValue) !== JSON.stringify(t.rawValue);
    const yearChanged = b.year !== t.year;
    const unitChanged = b.unit !== t.unit;
    if (valChanged || yearChanged || unitChanged) {
      const delta = diffNum(b.value, t.value);
      const deltaPct = b.value !== null && t.value !== null && Math.abs(b.value) > EPS ? ((t.value - b.value) / Math.abs(b.value)) * 100 : null;
      changedIndicatorsAll.push({
        id,
        constellation: t.constellation,
        label: t.label,
        unit: t.unit,
        baseUnit: unitChanged ? b.unit : undefined,
        baseYear: b.year,
        targetYear: t.year,
        baseValue: b.value ?? b.rawValue,
        targetValue: t.value ?? t.rawValue,
        delta,
        deltaPct,
        baseSource: b.source,
        targetSource: t.source,
      });
    }
  }
}

for (const [id, b] of baseIndMap) {
  if (!targetIndMap.has(id)) removedIndicators.push(b);
}

addedIndicators.sort((a, b) => a.id.localeCompare(b.id));
removedIndicators.sort((a, b) => a.id.localeCompare(b.id));
changedIndicatorsAll.sort((a, b) => Math.abs(b.deltaPct ?? 0) - Math.abs(a.deltaPct ?? 0) || Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0) || a.id.localeCompare(b.id));

const shownChangedIndicators = limit > 0 ? changedIndicatorsAll.slice(0, limit) : changedIndicatorsAll;

const sumField = (items, field) => items.reduce((acc, row) => acc + (typeof row[field] === "number" ? row[field] : 0), 0);

const baseTotals = {
  spendingLineCount: baseLines.items.length,
  indicatorCount: baseInds.length,
  budget: sumField(baseLines.items, "budget"),
  actual: sumField(baseLines.items, "actual"),
  gap: sumField(baseLines.items, "gap"),
  revenueActual: sumField(baseLines.items, "revenueActual"),
};
const targetTotals = {
  spendingLineCount: targetLines.items.length,
  indicatorCount: targetInds.length,
  budget: sumField(targetLines.items, "budget"),
  actual: sumField(targetLines.items, "actual"),
  gap: sumField(targetLines.items, "gap"),
  revenueActual: sumField(targetLines.items, "revenueActual"),
};

const totalChanges =
  addedLines.length +
  removedLines.length +
  changedLinesAll.length +
  addedIndicators.length +
  removedIndicators.length +
  changedIndicatorsAll.length;

const payload = {
  base: {
    path: basePath,
    schemaVersion: base.schemaVersion ?? null,
    sourcesAsOf: base.sourcesAsOf ?? null,
    spendingLinesYear: baseLines.year,
    totals: baseTotals,
  },
  target: {
    path: targetPath,
    schemaVersion: target.schemaVersion ?? null,
    sourcesAsOf: target.sourcesAsOf ?? null,
    spendingLinesYear: targetLines.year,
    totals: targetTotals,
  },
  filters: {
    minDelta,
    limit,
  },
  summary: {
    totalChanges,
    isIdentical: totalChanges === 0,
    deltaBudget: targetTotals.budget - baseTotals.budget,
    deltaActual: targetTotals.actual - baseTotals.actual,
    deltaGap: targetTotals.gap - baseTotals.gap,
    deltaRevenueActual: targetTotals.revenueActual - baseTotals.revenueActual,
    spendingLines: {
      added: addedLines.length,
      removed: removedLines.length,
      changed: changedLinesAll.length,
      changedMatchingFilter: filteredChangedLines.length,
    },
    indicators: {
      added: addedIndicators.length,
      removed: removedIndicators.length,
      changed: changedIndicatorsAll.length,
    },
  },
  spendingLines: {
    added: addedLines,
    removed: removedLines,
    changed: shownChangedLines,
    changedTruncated: filteredChangedLines.length > shownChangedLines.length,
  },
  indicators: {
    added: addedIndicators,
    removed: removedIndicators,
    changed: shownChangedIndicators,
    changedTruncated: changedIndicatorsAll.length > shownChangedIndicators.length,
  },
};

if (asJson) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

console.log("Stato finanziario di Lugano — Catalog Snapshot Diff");
console.log(`Base:   ${basePath} (as of ${base.sourcesAsOf ?? "unknown"}, year ${baseLines.year ?? "—"})`);
console.log(`Target: ${targetPath} (as of ${target.sourcesAsOf ?? "unknown"}, year ${targetLines.year ?? "—"})`);
console.log(`Filter: --min-delta ${minDelta} mio CHF | --limit ${limit === 0 ? "all" : limit}`);
console.log(
  `Totals: budget ${fmtSigned(payload.summary.deltaBudget)} | actual ${fmtSigned(payload.summary.deltaActual)} | gap ${fmtSigned(payload.summary.deltaGap)} | revenue ${fmtSigned(payload.summary.deltaRevenueActual)} mio CHF`
);
console.log(
  `Changes: ${totalChanges} total — lines (+${addedLines.length} / −${removedLines.length} / ~${changedLinesAll.length}), indicators (+${addedIndicators.length} / −${removedIndicators.length} / ~${changedIndicatorsAll.length})`
);

if (totalChanges === 0) {
  console.log("\n0 changes detected — catalogs are identical across spending lines and indicators.");
  process.exit(0);
}

if (addedLines.length > 0) {
  console.log(`\nAdded spending lines (${addedLines.length}):`);
  printTable(
    ["Code", "Line", "Budget", "Actual", "Gap"],
    addedLines.map((l) => [l.code, l.label.slice(0, 40), fmtNum(l.budget), fmtNum(l.actual), fmtNum(l.gap)])
  );
}

if (removedLines.length > 0) {
  console.log(`\nRemoved spending lines (${removedLines.length}):`);
  printTable(
    ["Code", "Line", "Budget", "Actual", "Gap"],
    removedLines.map((l) => [l.code, l.label.slice(0, 40), fmtNum(l.budget), fmtNum(l.actual), fmtNum(l.gap)])
  );
}

if (shownChangedLines.length > 0) {
  console.log(`\nSpending line changes (showing ${shownChangedLines.length} of ${filteredChangedLines.length} matching, sorted by max |delta|, mio CHF):`);
  printTable(
    ["Code", "Line", "ΔBudget", "ΔActual", "ΔGap", "Base→Target Actual"],
    shownChangedLines.map((l) => [
      l.code,
      l.label.slice(0, 34),
      fmtSigned(l.deltaBudget),
      fmtSigned(l.deltaActual),
      fmtSigned(l.deltaGap),
      `${fmtNum(l.baseActual)} → ${fmtNum(l.targetActual)}`,
    ])
  );
  if (filteredChangedLines.length > shownChangedLines.length) {
    console.log(`... (${filteredChangedLines.length - shownChangedLines.length} more line changes; use --limit 0 or --json)`);
  }
} else if (changedLinesAll.length > 0) {
  console.log(`\nNo spending line changes meet --min-delta ${minDelta} mio CHF (${changedLinesAll.length} smaller changes hidden).`);
}

if (addedIndicators.length > 0) {
  console.log(`\nAdded indicators (${addedIndicators.length}):`);
  printTable(
    ["ID", "Label", "Value", "Year", "Source"],
    addedIndicators.map((i) => [
      i.id,
      i.label.slice(0, 30),
      `${fmtNum(i.value)} ${i.unit ?? ""}`.trim(),
      i.year ?? "—",
      formatSourceBrief(i.source).slice(0, 48),
    ])
  );
}

if (removedIndicators.length > 0) {
  console.log(`\nRemoved indicators (${removedIndicators.length}):`);
  printTable(
    ["ID", "Label", "Value", "Year", "Source"],
    removedIndicators.map((i) => [
      i.id,
      i.label.slice(0, 30),
      `${fmtNum(i.value)} ${i.unit ?? ""}`.trim(),
      i.year ?? "—",
      formatSourceBrief(i.source).slice(0, 48),
    ])
  );
}

if (shownChangedIndicators.length > 0) {
  console.log(`\nIndicator changes (showing ${shownChangedIndicators.length} of ${changedIndicatorsAll.length}):`);
  printTable(
    ["ID", "Base→Target", "Delta", "Years", "Target Source"],
    shownChangedIndicators.map((i) => [
      i.id,
      `${fmtNum(i.baseValue)} → ${fmtNum(i.targetValue)} ${i.unit ?? ""}`.trim(),
      i.deltaPct !== null ? `${fmtSigned(i.delta)} (${fmtSigned(i.deltaPct, 1)}%)` : fmtSigned(i.delta),
      `${i.baseYear ?? "—"}→${i.targetYear ?? "—"}`,
      formatSourceBrief(i.targetSource).slice(0, 48),
    ])
  );
  if (changedIndicatorsAll.length > shownChangedIndicators.length) {
    console.log(`... (${changedIndicatorsAll.length - shownChangedIndicators.length} more indicator changes; use --limit 0 or --json)`);
  }
}
