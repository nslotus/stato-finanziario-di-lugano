// Zero-dependency decision & financial explorer CLI for humans and AI agents.
// Reads strictly from verified repository data (catalog/*.json, docs/data/tax.json,
// docs/data/agent/*.json, src/missing.json) — no hard-coded numbers, no network.
//
// Usage:
//   node tools/explore.mjs summary [--json]
//   node tools/explore.mjs lines [--sector 0..9] [--over|--under] [--min-gap N] [--sort gap|abs-gap|actual|budget|pct] [--limit N] [--json]
//   node tools/explore.mjs contracts [--json]
//   node tools/explore.mjs investments [--json]
//   node tools/explore.mjs real-estate [--json]
//   node tools/explore.mjs business [--json]
//   node tools/explore.mjs tax <amount-chf> [--basis net|gross] [--level functions|lines] [--limit N] [--json]
//   node tools/explore.mjs brief [--limit N] [--json]
//   node tools/explore.mjs calendar [--json]
//   node tools/explore.mjs programs [--category cat] [--for group] [--json]
//   node tools/explore.mjs search <query> [--limit N] [--json]
//   node tools/explore.mjs gaps [--issue N] [--holder text] [--json]

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const args = process.argv.slice(2);
const cmd = args[0] && !args[0].startsWith("-") ? args[0] : "help";
const rest = cmd === "help" ? [] : args.slice(1);

const hasFlag = (name) => rest.includes(`--${name}`);
const getOpt = (name, fallback = null) => {
  const idx = rest.indexOf(`--${name}`);
  if (idx === -1 || idx + 1 >= rest.length) return fallback;
  return rest[idx + 1];
};
const asJson = hasFlag("json");

const fmtNum = (v, d = 2) => {
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  const sign = v < 0 ? "−" : "";
  const abs = Math.abs(v).toFixed(d);
  const [i, f] = abs.split(".");
  return `${sign}${i.replace(/\B(?=(\d{3})+(?!\d))/g, "'")}${f ? `.${f}` : ""}`;
};
const outJson = (obj) => console.log(JSON.stringify(obj, null, 2));
const pickText = (v) => (typeof v === "string" ? v : v && typeof v === "object" ? v.en || v.it || "" : "");

const loadLines = () => {
  const f = readJson("catalog/funzioni.json");
  return f.lines25.map((row) => {
    const budget = row.p25;
    const actual = row.c25;
    const gap = actual - budget;
    const gapPct = budget ? (gap / budget) * 100 : null;
    return {
      code: row.code,
      sector: row.code.slice(0, 1),
      label: row.label,
      budget2025: budget,
      actual2025: actual,
      gap2025: gap,
      gapPct2025: gapPct,
      revBudget2025: row.rp25,
      revActual2025: row.rc25,
      pagesP: row.pagesP,
      pagesC: row.pagesC,
    };
  });
};

const loadStars = () => readJson("catalog/stars.json");

const loadGaps = () => {
  if (exists("docs/data/agent/gaps.json")) return readJson("docs/data/agent/gaps.json").items;
  return readJson("src/missing.json");
};

const printTable = (headers, rows) => {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i] ?? "").length)));
  const fmtRow = (r) => r.map((c, i) => String(c ?? "").padEnd(widths[i])).join("  ");
  console.log(fmtRow(headers));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const r of rows) console.log(fmtRow(r));
};

const cmdSummary = () => {
  const lines = loadLines();
  const starsData = loadStars();
  const tax = readJson("docs/data/tax.json");
  const totalBudget = lines.reduce((a, r) => a + r.budget2025, 0);
  const totalActual = lines.reduce((a, r) => a + r.actual2025, 0);
  const totalGap = totalActual - totalBudget;
  const totalRevActual = lines.reduce((a, r) => a + (r.revActual2025 ?? 0), 0);
  const topOver = [...lines].sort((a, b) => b.gap2025 - a.gap2025).slice(0, 5);
  const topUnder = [...lines].sort((a, b) => a.gap2025 - b.gap2025).slice(0, 5);
  const commesse = starsData.stars.find((s) => s.id === "economia.commesse");
  const invPlan = starsData.stars.find((s) => s.id === "finanze.piano-investimenti");
  const opere = starsData.stars.find((s) => s.id === "finanze.opere");

  const payload = {
    sourcesAsOf: starsData.sourcesAsOf ?? null,
    currency: "CHF",
    unit: "mio CHF",
    spendingLinesCount: lines.length,
    totalBudget2025: totalBudget,
    totalActual2025: totalActual,
    totalGap2025: totalGap,
    totalRevenueActual2025: totalRevActual,
    taxYear: tax.year ?? null,
    taxMultiplier: tax.multiplier ?? null,
    keyCommercialIndicators: {
      contracts2025: commesse ? { value: commesse.value, unit: commesse.unit, year: commesse.year } : null,
      plannedInvestments: invPlan ? { value: invPlan.value, unit: invPlan.unit, year: invPlan.year } : null,
      unspentInvestmentCredit: opere ? { value: opere.value, unit: opere.unit, year: opere.year } : null,
    },
    topOverBudget: topOver,
    topUnderBudget: topUnder,
    dataGapCount: loadGaps().length,
  };

  if (asJson) return outJson(payload);

  console.log("Stato finanziario di Lugano — Decision Summary");
  console.log(`Sources as of: ${payload.sourcesAsOf ?? "unknown"} | Unit: mio CHF`);
  console.log(`2025 Budget:   ${fmtNum(totalBudget)} mio CHF`);
  console.log(`2025 Actual:   ${fmtNum(totalActual)} mio CHF`);
  console.log(`2025 Gap:      ${fmtNum(totalGap)} mio CHF (actual − budget)`);
  console.log(`2025 Revenue:  ${fmtNum(totalRevActual)} mio CHF`);
  console.log(`Indicators:    ${starsData.stars.length} sourced | Documented data gaps: ${payload.dataGapCount}`);
  if (commesse) console.log(`Contracts 2025 (direct/invited): ${fmtNum(commesse.value)} ${commesse.unit}`);
  if (invPlan) console.log(`Planned investment (to ${invPlan.year}): ${fmtNum(invPlan.value)} ${invPlan.unit}`);
  if (opere) console.log(`Unspent investment credit:       ${fmtNum(opere.value)} ${opere.unit}`);

  console.log("\nLargest over-budget lines (2025):");
  printTable(
    ["Code", "Line", "Budget", "Actual", "Gap", "Pages"],
    topOver.map((r) => [r.code, r.label.slice(0, 38), fmtNum(r.budget2025), fmtNum(r.actual2025), fmtNum(r.gap2025), `p.${r.pagesP}/${r.pagesC}`])
  );
  console.log("\nLargest under-budget lines (2025):");
  printTable(
    ["Code", "Line", "Budget", "Actual", "Gap", "Pages"],
    topUnder.map((r) => [r.code, r.label.slice(0, 38), fmtNum(r.budget2025), fmtNum(r.actual2025), fmtNum(r.gap2025), `p.${r.pagesP}/${r.pagesC}`])
  );
};

const cmdLines = () => {
  let lines = loadLines();
  const sector = getOpt("sector");
  const minGap = getOpt("min-gap");
  const sort = getOpt("sort", "abs-gap");
  const limit = Number(getOpt("limit", "20"));

  if (sector !== null) lines = lines.filter((r) => r.sector === String(sector));
  if (hasFlag("over")) lines = lines.filter((r) => r.gap2025 > 0);
  if (hasFlag("under")) lines = lines.filter((r) => r.gap2025 < 0);
  if (minGap !== null) {
    const threshold = Number(minGap);
    if (Number.isFinite(threshold)) lines = lines.filter((r) => Math.abs(r.gap2025) >= threshold);
  }

  const comparators = {
    gap: (a, b) => b.gap2025 - a.gap2025,
    "abs-gap": (a, b) => Math.abs(b.gap2025) - Math.abs(a.gap2025),
    actual: (a, b) => b.actual2025 - a.actual2025,
    budget: (a, b) => b.budget2025 - a.budget2025,
    pct: (a, b) => Math.abs(b.gapPct2025 ?? 0) - Math.abs(a.gapPct2025 ?? 0),
  };
  lines.sort(comparators[sort] ?? comparators["abs-gap"]);
  const sliced = Number.isFinite(limit) && limit > 0 ? lines.slice(0, limit) : lines;

  if (asJson) return outJson({ unit: "mio CHF", count: sliced.length, totalMatched: lines.length, items: sliced });
  console.log(`Showing ${sliced.length} of ${lines.length} spending lines (mio CHF, sort=${sort}):`);
  printTable(
    ["Code", "Line", "Budget", "Actual", "Gap", "Gap %", "Pages"],
    sliced.map((r) => [
      r.code,
      r.label.slice(0, 36),
      fmtNum(r.budget2025),
      fmtNum(r.actual2025),
      fmtNum(r.gap2025),
      r.gapPct2025 !== null ? `${fmtNum(r.gapPct2025, 1)}%` : "—",
      `p.${r.pagesP}/${r.pagesC}`,
    ])
  );
};

const cmdIndicator = (ids, title) => {
  const starsData = loadStars();
  const found = ids.map((id) => starsData.stars.find((s) => s.id === id)).filter(Boolean);
  if (asJson) return outJson({ title, count: found.length, items: found });

  console.log(title);
  for (const s of found) {
    console.log(`\n[${s.id}] ${pickText(s.label)} — ${fmtNum(s.value)} ${s.unit} (${s.year})`);
    if (s.source?.ref || s.source?.title) {
      console.log(`  Source: ${s.source.title ?? ""} ${s.source.ref ?? ""}`.trim());
    }
    for (const block of s.detail ?? []) {
      const bTitle = pickText(block.title);
      const unit = block.chart?.unit ?? s.unit;
      console.log(`  • ${bTitle} (${unit})`);
      if (Array.isArray(block.chart?.data)) {
        for (const d of block.chart.data.slice(0, 12)) {
          console.log(`      ${pickText(d.label)}: ${fmtNum(d.value)} ${unit}`);
        }
        if (block.chart.data.length > 12) console.log(`      ... (${block.chart.data.length - 12} more rows; use --json)`);
      } else if (Array.isArray(block.chart?.series)) {
        console.log(`      ${block.chart.series.length} series available (use --json for full breakdown)`);
      }
    }
  }
};

const cmdSearch = () => {
  const query = rest.filter((a, i) => !a.startsWith("-") && rest[i - 1] !== "--limit").join(" ").trim();
  const limit = Number(getOpt("limit", "15"));
  if (!query) {
    console.error("Usage: node tools/explore.mjs search <query> [--limit N] [--json]");
    process.exit(1);
  }
  const q = query.toLowerCase();
  const lineHits = loadLines().filter((r) => `${r.code} ${r.label}`.toLowerCase().includes(q));
  const starHits = loadStars().stars.filter((s) =>
    `${s.id} ${s.constellation} ${pickText(s.label)} ${pickText(s.about)}`.toLowerCase().includes(q)
  );
  const gapHits = loadGaps().filter((g) => JSON.stringify(g).toLowerCase().includes(q));

  const payload = {
    query,
    lines: lineHits.slice(0, limit),
    indicators: starHits.slice(0, limit).map((s) => ({
      id: s.id,
      constellation: s.constellation,
      label: pickText(s.label),
      value: s.value,
      unit: s.unit,
      year: s.year,
      source: s.source ?? null,
    })),
    gaps: gapHits.map((g) => ({ issue: g.issue, title: pickText(g.title), holder: pickText(g.holder) })),
  };

  if (asJson) return outJson(payload);
  console.log(`Search results for "${query}":`);
  console.log(`- Spending lines: ${lineHits.length} (showing ${payload.lines.length})`);
  for (const r of payload.lines) {
    console.log(`    ${r.code} ${r.label} | Actual: ${fmtNum(r.actual2025)} mio CHF | Gap: ${fmtNum(r.gap2025)} (p.${r.pagesP}/${r.pagesC})`);
  }
  console.log(`- Indicators: ${starHits.length} (showing ${payload.indicators.length})`);
  for (const s of payload.indicators) {
    console.log(`    [${s.id}] ${s.label}: ${fmtNum(s.value)} ${s.unit} (${s.year})`);
  }
  console.log(`- Data gaps: ${gapHits.length}`);
  for (const g of payload.gaps) {
    console.log(`    #${g.issue} ${g.title} (holder: ${g.holder})`);
  }
};

const cmdGaps = () => {
  let gaps = loadGaps();
  const issue = getOpt("issue");
  const holder = getOpt("holder");
  if (issue !== null) gaps = gaps.filter((g) => String(g.issue) === String(issue));
  if (holder !== null) gaps = gaps.filter((g) => pickText(g.holder).toLowerCase().includes(holder.toLowerCase()));

  if (asJson) return outJson({ count: gaps.length, items: gaps });
  console.log(`Documented data gaps (${gaps.length}):`);
  for (const g of gaps) {
    console.log(`\n#${g.issue} ${pickText(g.title)} [${g.commercialRelevance ?? "documented"}]`);
    console.log(`  Holder:   ${pickText(g.holder)}`);
    if (g.expectedReleaseWindow) console.log(`  Window:   ${g.expectedReleaseWindow}`);
    console.log(`  Missing:  ${pickText(g.missing)}`);
    if (g.foiTemplate?.en) console.log(`  FOI (EN): ${g.foiTemplate.en}`);
  }
};

const loadTaxData = () => {
  if (exists("docs/data/tax.json")) return readJson("docs/data/tax.json");
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "docs/data/tax.js"), "utf8"), ctx);
  return ctx.window.TAX;
};

const cmdTax = () => {
  const raw = rest.find((a) => !a.startsWith("-")) ?? "";
  const basis = getOpt("basis", "net");
  const level = getOpt("level", "lines");
  const limit = Number(getOpt("limit", "15"));
  const { parseAmount, allocate } = require(path.join(ROOT, "docs/assets/tax-calc.js"));
  const parsed = parseAmount(raw);
  if (parsed.error) {
    console.error(`Invalid amount "${raw}": ${parsed.error}. Usage: node tools/explore.mjs tax <amount-chf> [--basis net|gross] [--level functions|lines] [--limit N] [--json]`);
    process.exit(1);
  }
  const TAX = loadTaxData();
  const labelMap = new Map(
    (level === "functions" ? TAX.functions ?? [] : TAX.lines ?? []).map((x) => [x.code, pickText(x.name ?? x.label ?? "")])
  );
  if (level === "lines") {
    for (const l of loadLines()) if (!labelMap.get(l.code)) labelMap.set(l.code, l.label);
  }
  const res = allocate(parsed.value, TAX, { level, basis });
  const sorted = [...res.rows].sort((a, b) => b.chf - a.chf).map((r) => ({ ...r, label: labelMap.get(r.code) ?? r.code }));
  const shown = Number.isFinite(limit) && limit > 0 ? sorted.slice(0, limit) : sorted;

  const payload = {
    input: raw,
    amountChf: parsed.value,
    totalAllocatedChf: res.total,
    basis,
    level,
    year: TAX.year ?? null,
    multiplier: TAX.multiplier ?? null,
    rowCount: sorted.length,
    rows: shown,
  };
  if (asJson) return outJson(payload);

  console.log(`Estimated allocation of CHF ${fmtNum(res.total, res.unit < 1 ? 2 : 0)} (${basis} basis, ${level}, ${TAX.year ?? ""} accounts):`);
  printTable(
    ["Code", "Label", "CHF", "Share %"],
    shown.map((r) => [r.code, pickText(r.label).slice(0, 42), fmtNum(r.chf, res.unit < 1 ? 2 : 0), `${fmtNum((r.share ?? 0) * 100, 1)}%`])
  );
  if (sorted.length > shown.length) console.log(`... (${sorted.length - shown.length} more rows; use --limit 100 or --json)`);
};

const cmdBrief = () => {
  const limit = Number(getOpt("limit", "10"));
  const perche = readJson("src/perche.json");
  const vincoli = readJson("src/vincoli.json");
  const linesByCode = new Map(loadLines().map((l) => [l.code, l]));
  const reasonEntries = Object.entries(perche.lines ?? {}).map(([code, info]) => {
    const line = linesByCode.get(code);
    return {
      code,
      label: line?.label ?? code,
      gap2025MioChf: line?.gap2025 ?? null,
      reason: info,
    };
  });
  reasonEntries.sort((a, b) => Math.abs(b.gap2025MioChf ?? 0) - Math.abs(a.gap2025MioChf ?? 0));
  const shown = Number.isFinite(limit) && limit > 0 ? reasonEntries.slice(0, limit) : reasonEntries;
  const groups = Object.entries(vincoli.groups ?? {}).map(([key, info]) => ({ key, ...info }));
  const gaps = loadGaps();

  const payload = {
    largeGapReasonsCount: reasonEntries.length,
    netGapReasonsCount: Object.keys(perche.net ?? {}).length,
    constraintGroupsCount: groups.length,
    dataGapsCount: gaps.length,
    largeGapReasons: shown,
    constraintGroups: groups,
    gaps: gaps.map((g) => ({ issue: g.issue, slug: g.slug ?? null, title: g.title, holder: g.holder, commercialRelevance: g.commercialRelevance ?? null })),
  };
  if (asJson) return outJson(payload);

  console.log("Civic Analyst & Journalist Briefing");
  console.log(`Large-gap City explanations: ${payload.largeGapReasonsCount} gross, ${payload.netGapReasonsCount} net`);
  console.log(`Mandated/consortium constraint groups: ${payload.constraintGroupsCount} | Data gaps: ${payload.dataGapsCount}\n`);
  console.log(`Top ${shown.length} explained gross gaps (2025):`);
  for (const r of shown) {
    const summary = pickText(r.reason?.why ?? r.reason?.summary ?? r.reason?.text ?? r.reason?.note ?? "");
    console.log(`  ${r.code} ${r.label} (${fmtNum(r.gap2025MioChf)} mio CHF)${summary ? `: ${summary.slice(0, 120)}` : ""}`);
  }
  console.log("\nMandated / cantonal / consortium constraint groups:");
  for (const g of groups) {
    console.log(`  [${g.key}] ${pickText(g.label ?? g.title ?? g.name ?? g.key)}`);
  }
};

const cmdCalendar = () => {
  const cal = exists("docs/data/agent/calendar.json")
    ? readJson("docs/data/agent/calendar.json").events
    : readJson("src/calendar.json");
  if (asJson) return outJson({ count: cal.length, ics: "docs/calendar.ics", events: cal });
  console.log(`Lugano Budget & Data Release Calendar (${cal.length} milestones; subscribe: docs/calendar.ics):`);
  for (const e of cal) {
    const alarm = e.alarmDaysBefore ? ` [alarm: ${e.alarmDaysBefore}d before]` : "";
    console.log(`  • ${e.window} — ${pickText(e.title)}${alarm}`);
  }
};

const cmdPrograms = () => {
  const raw = exists("docs/data/agent/programs.json")
    ? readJson("docs/data/agent/programs.json").items
    : readJson("src/programs.json");
  const cat = getOpt("category");
  const audience = getOpt("for");
  let items = raw;
  if (cat !== null) items = items.filter((p) => p.category === cat);
  if (audience !== null) items = items.filter((p) => (p.eligibility ?? []).includes(audience));
  if (asJson) return outJson({ count: items.length, total: raw.length, items });
  console.log(`Verified public programs & initiatives (${items.length} of ${raw.length}; always confirm on official source):`);
  for (const p of items) {
    console.log(`\n[${p.category}] ${pickText(p.title)}`);
    console.log(`  For:    ${(p.eligibility ?? []).join(", ")} | Link: ${p.linkedIndicator ?? p.linkedLine ?? "—"}`);
    if (p.officialUrl) console.log(`  Source: ${p.officialUrl}`);
  }
};

switch (cmd) {
  case "summary":
    cmdSummary();
    break;
  case "lines":
    cmdLines();
    break;
  case "contracts":
    cmdIndicator(["economia.commesse"], "Lugano 2025 Direct and Invited Contracts");
    break;
  case "investments":
    cmdIndicator(["finanze.piano-investimenti", "finanze.opere"], "Lugano Investment Plan & Unspent Credits");
    break;
  case "real-estate":
    cmdIndicator(
      ["finanze.piano-rivalorizzazioni", "finanze.piano-debito", "finanze.piano-investimenti", "economia.transazioni", "economia.sfitto"],
      "Lugano Real Estate, Assets for Sale & Debt Trajectory"
    );
    break;
  case "business":
    cmdIndicator(
      [
        "finanze.imposte-pg",
        "finanze.pg-cantone",
        "economia.utile-pg",
        "economia.pg-senza-utile",
        "economia.forme-giuridiche",
        "economia.addetti",
        "economia.aziende",
        "economia.promozione",
      ],
      "Lugano Business, Company Tax & Workforce Indicators"
    );
    break;
  case "tax":
    cmdTax();
    break;
  case "brief":
    cmdBrief();
    break;
  case "calendar":
    cmdCalendar();
    break;
  case "programs":
    cmdPrograms();
    break;
  case "search":
    cmdSearch();
    break;
  case "gaps":
    cmdGaps();
    break;
  default:
    console.log(`Stato finanziario di Lugano — Local Decision Explorer CLI

Commands:
  summary       2025 budget vs actual, top variances, key commercial indicators
  lines         Filter/sort 72 spending lines (--sector, --over, --under, --min-gap, --sort, --limit)
  contracts     2025 direct and invited contracts breakdown (economia.commesse)
  investments   2026-2033 investment plan & unspent credits (finanze.piano-investimenti, finanze.opere)
  real-estate   Assets to sell, property sales, vacancy, debt & investment plan
  business      Company tax, profits, legal forms, jobs, workplaces & promotion
  tax <chf>     Allocate a municipal tax amount (--basis net|gross, --level functions|lines, --limit N)
  brief         City explanations for large gaps, mandated/consortium constraints & data gaps
  calendar      Upcoming budget, accounts & stats milestones (ICS feed: docs/calendar.ics)
  programs      Repo-verified programs & initiatives (--category, --for residents|businesses|...)
  search <q>    Search across spending lines, indicators, and data gaps
  gaps          List documented data gaps & FOI templates (--issue, --holder)

Add --json to any command for structured agent-ready output.`);
}
