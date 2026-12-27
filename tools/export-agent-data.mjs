// Zero-dependency deterministic exporter that publishes agent-ready open data
// under docs/data/agent/ and docs/llms.txt from the verified catalog/*.json,
// docs/data/tax.json, and src/missing.json files.
//
// Run: node tools/export-agent-data.mjs
// Never hand-edit generated files in docs/data/agent/ or docs/llms.txt.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const writeFile = (rel, content) => {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
};

const starsData = readJson("catalog/stars.json");
const funzioni = readJson("catalog/funzioni.json");
const dicasteri = readJson("catalog/dicasteri.json");
const personale = readJson("catalog/personale.json");
const loadTax = () => {
  const jsonPath = path.join(ROOT, "docs/data/tax.json");
  if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "docs/data/tax.js"), "utf8"), ctx);
  return ctx.window.TAX;
};
const tax = loadTax();
const missingRaw = readJson("src/missing.json");
const perche = readJson("src/perche.json");
const vincoli = readJson("src/vincoli.json");
const programsRaw = readJson("src/programs.json");

// Metadata enrichment for the 7 documented data gaps in src/missing.json.
// Contains zero invented figures; only structured fields, release windows
// (matching FUTURE_REMINDER.md), and FOI request templates.
const GAP_ENRICHMENT = {
  1: {
    slug: "staff-and-workload",
    missingFields: [
      "activity_count_cleaning_service",
      "activity_count_roads_and_hills",
      "activity_count_building_maintenance",
      "activity_count_finance_and_tax",
      "multi_year_activity_by_cost_centre",
      "perimetro_di_attivita_review",
    ],
    expectedReleaseWindow: "2027-04 (Consuntivo 2026) — partial; full review unpublished",
    commercialRelevance: "medium",
    decisionUseCases: [
      "Benchmark outsourcing vs. in-house municipal service delivery",
      "Identify services with staffing growth or contraction relative to workload",
    ],
    foiTemplate: {
      it: "Si richiede l'accesso ai conteggi annuali di attività (serie pluriennale, collegati al centro di costo) per i servizi di pulizia, strade e zone collinari, manutenzione/gestione immobili e servizi finanziari/contribuzioni, nonché all'eventuale revisione del «perimetro di attività» annunciata nel 2024.",
      en: "Requesting multi-year annual activity counts (linked by cost centre) for cleaning, roads and hill zones, building maintenance/management, and finance/tax services, plus the review of the administration's 'perimetro di attività' announced in 2024.",
    },
  },
  2: {
    slug: "mandated-vs-discretionary",
    missingFields: [
      "spending_by_legal_basis_federal",
      "spending_by_legal_basis_cantonal",
      "spending_by_legal_basis_municipal_regulation",
      "spending_by_legal_basis_discretionary",
      "service_mapping_2024",
    ],
    expectedReleaseWindow: "Unscheduled",
    commercialRelevance: "high",
    decisionUseCases: [
      "Separate policy-changeable spending from legally mandated costs",
      "Assess fiscal flexibility and tax-multiplier risk for residents and businesses",
    ],
    foiTemplate: {
      it: "Si richiede il dettaglio della spesa comunale suddivisa per base legale (legge federale, legge cantonale, regolamento comunale, scelta discrezionale del Municipio) e la mappatura dei servizi annunciata nel 2024.",
      en: "Requesting the line-by-line breakdown of City spending by legal basis (federal law, cantonal law, municipal regulation, discretionary Municipio choice) and the service mapping announced in 2024.",
    },
  },
  3: {
    slug: "consortia-and-agreements",
    missingFields: [
      "intermunicipal_agreements_list",
      "agreement_partners",
      "agreement_costs_and_revenues_chf",
      "consortium_amount_chf_next_to_share",
    ],
    expectedReleaseWindow: "2027-04 (Consuntivo 2026) — partial",
    commercialRelevance: "medium",
    decisionUseCases: [
      "Evaluate cross-municipal market size for shared services and tenders",
      "Compare governance voting share vs. financial exposure in consortia",
    ],
    foiTemplate: {
      it: "Si richiede l'elenco completo delle convenzioni intercomunali (servizi prestati o ricevuti, comuni partner, costi e ricavi annui in CHF) e, per ciascun consorzio, l'importo effettivo in CHF accanto alla quota percentuale di Lugano.",
      en: "Requesting the complete list of intermunicipal agreements (services provided or received, partner municipalities, annual costs and revenue in CHF) and, for each consortium, the exact CHF amount alongside Lugano's percentage share.",
    },
  },
  4: {
    slug: "subsidies-and-concessions",
    missingFields: [
      "care_home_financing_by_institution",
      "spitex_financing_by_institution",
      "contributions_by_recipient_amount_purpose",
      "economic_promotion_targets_and_results",
      "concessions_by_holder",
    ],
    expectedReleaseWindow: "Unscheduled",
    commercialRelevance: "high",
    decisionUseCases: [
      "Map municipal subsidy ecosystems and funding criteria for local organizations",
      "Identify concession holders and renewal timelines",
      "Measure ROI of economic-promotion spending",
    ],
    foiTemplate: {
      it: "Si richiede il dettaglio per beneficiario, importo e scopo dei finanziamenti a case per anziani e SPITEX, degli altri contributi e sussidi comunali, delle misure di promozione economica con obiettivi e risultati, e l'elenco delle concessioni con relativo titolare.",
      en: "Requesting recipient, amount, and purpose breakdowns for care-home and SPITEX financing, other municipal subsidies/contributions, economic-promotion measures with targets and results, and concessions listed by holder.",
    },
  },
  5: {
    slug: "recovery-plan-and-investment",
    missingFields: [
      "recovery_measures_22_9m_target_deadline_progress",
      "unified_investment_register_credit_spend_progress_schedule",
    ],
    expectedReleaseWindow: "2027-02/03 (Preventivo 2027 vote) and 2027-04 (Consuntivo 2026)",
    commercialRelevance: "high",
    decisionUseCases: [
      "Track multi-year capital-works pipelines and slipped credits for contractors",
      "Monitor the 22 municipal assets slated for sale and recovery-plan execution",
      "Model future debt and tax-multiplier trajectories",
    ],
    foiTemplate: {
      it: "Si richiede l'elenco aggiornato delle misure di risanamento da CHF 22.9 mio con obiettivo, scadenza e stato di avanzamento, e un registro unico delle opere d'investimento che unisca credito votato, spesa cumulata, avanzamento percentuale e calendario.",
      en: "Requesting the updated list of the CHF 22.9M recovery measures with target, deadline, and progress, plus a single unified register of investment works combining voted credit, cumulative spend, percent progress, and schedule.",
    },
  },
  6: {
    slug: "permits-procurement-companies",
    missingFields: [
      "permit_and_licence_processing_times",
      "contracts_under_chf_5000",
      "contracts_prior_years",
      "company_births_arrivals_departures_closures_annual",
    ],
    expectedReleaseWindow: "2027-01/02 (2026 City stats) and 2027-04 (Consuntivo 2026)",
    commercialRelevance: "very_high",
    decisionUseCases: [
      "Benchmark municipal procurement pricing and win patterns for bidders",
      "Estimate real estate / construction approval lead times",
      "Track net business formation and relocation momentum in Lugano",
    ],
    foiTemplate: {
      it: "Si richiede la pubblicazione dei tempi medi e mediani di rilascio di permessi e licenze edilizie, dell'elenco delle commesse comunali inferiori a CHF 5'000 e degli anni precedenti, nonché dei dati annuali su imprese nate, arrivate, trasferite e cessate.",
      en: "Requesting average and median processing times for building permits and licences, lists of municipal contracts below CHF 5,000 and for prior years, and annual counts of companies founded, arrived, relocated, and closed.",
    },
  },
  7: {
    slug: "training-and-back-to-work",
    missingFields: [
      "cost_per_employment_service",
      "placement_outcomes_6_months",
      "placement_outcomes_12_months",
    ],
    expectedReleaseWindow: "2027-04 (Consuntivo 2026) — partial",
    commercialRelevance: "medium",
    decisionUseCases: [
      "Evaluate training-provider effectiveness and local talent pipeline outcomes",
      "Compare cost-per-placement across municipal employment programs",
    ],
    foiTemplate: {
      it: "Si richiede il costo annuo separato per ciascun servizio di formazione e reinserimento (LuganoNetWork, Spazio lavoro e formazione, Punto digitale, eQuiD) e i relativi tassi di inserimento a 6 e 12 mesi.",
      en: "Requesting separate annual costs for each training and back-to-work service (LuganoNetWork, Spazio lavoro e formazione, Punto digitale, eQuiD) along with 6-month and 12-month placement outcomes.",
    },
  },
};

// Build clean spending lines array from catalog/funzioni.json (2025 accounts).
const round6 = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null);

const spendingLines = funzioni.lines25.map((row) => {
  const budget = round6(row.p25);
  const actual = round6(row.c25);
  const gap = budget !== null && actual !== null ? round6(actual - budget) : null;
  const gapPct = budget && budget !== 0 && gap !== null ? Math.round((gap / budget) * 10000) / 100 : null;
  const revBudget = round6(row.rp25);
  const revActual = round6(row.rc25);
  const netActual = actual !== null && revActual !== null ? round6(actual - revActual) : null;
  return {
    code: row.code,
    sectorCode: row.code.slice(0, 1),
    label: row.label,
    unit: "mio CHF",
    year: 2025,
    budget2025: budget,
    actual2025: actual,
    gap2025: gap,
    gapPct2025: gapPct,
    revenueBudget2025: revBudget,
    revenueActual2025: revActual,
    netActual2025: netActual,
    sourcePages: {
      budget: row.pagesP ?? null,
      actual: row.pagesC ?? null,
    },
  };
});

const totalBudget2025 = round6(spendingLines.reduce((acc, r) => acc + (r.budget2025 ?? 0), 0));
const totalActual2025 = round6(spendingLines.reduce((acc, r) => acc + (r.actual2025 ?? 0), 0));
const totalRevBudget2025 = round6(spendingLines.reduce((acc, r) => acc + (r.revenueBudget2025 ?? 0), 0));
const totalRevActual2025 = round6(spendingLines.reduce((acc, r) => acc + (r.revenueActual2025 ?? 0), 0));

const catalogExport = {
  schemaVersion: "1.0.0",
  project: "stato-finanziario-di-lugano",
  municipality: "Lugano (Ticino, Switzerland)",
  license: { code: "MIT", data: "CC-BY-4.0" },
  sourcesAsOf: starsData.sourcesAsOf ?? null,
  currency: "CHF",
  defaultUnit: "mio CHF",
  notes: [
    "Every figure is extracted from archived public documents in sources/ with SHA-256 verification.",
    "Independent project; not produced, reviewed, or endorsed by the City of Lugano or the Canton of Ticino.",
    "No values are estimated to fill unpublished data; see gaps.json for missing items.",
  ],
  summary: {
    spendingLineCount: spendingLines.length,
    indicatorCount: starsData.stars.length,
    departmentCount: dicasteri.depts?.length ?? 0,
    totalBudget2025MioChf: totalBudget2025,
    totalActual2025MioChf: totalActual2025,
    totalGap2025MioChf: round6(totalActual2025 - totalBudget2025),
    totalRevenueBudget2025MioChf: totalRevBudget2025,
    totalRevenueActual2025MioChf: totalRevActual2025,
    taxYear: tax.year ?? null,
    taxMultiplier: tax.multiplier ?? null,
    staffYear: personale.year ?? null,
    staffBudgetYear: personale.budgetYear ?? null,
  },
  spendingLines2025: {
    source: funzioni.linesSource ?? null,
    items: spendingLines,
  },
  groups2025: funzioni.groups25 ?? [],
  indicators: starsData.stars.map((st) => ({
    id: st.id,
    constellation: st.constellation,
    label: st.label,
    about: st.about ?? null,
    value: st.value,
    unit: st.unit,
    year: st.year,
    area: st.area ?? null,
    kind: st.kind ?? null,
    method: st.method ?? null,
    source: st.source ?? null,
    comparison: st.comparison ?? null,
    related: st.related ?? [],
    detail: st.detail ?? [],
  })),
  departments: {
    source: dicasteri.source ?? null,
    note: dicasteri.note ?? null,
    items: (dicasteri.depts ?? []).map((d) => ({
      code: d.code ?? d.id ?? null,
      name: d.name ?? d.label ?? null,
      costCentreCount: Array.isArray(d.cc) ? d.cc.length : Array.isArray(d.centres) ? d.centres.length : null,
      total: d.total ?? null,
    })),
  },
  staff: {
    year: personale.year,
    budgetYear: personale.budgetYear,
    permCount: Array.isArray(personale.perm) ? personale.perm.length : 0,
    tempCount: Array.isArray(personale.temp) ? personale.temp.length : 0,
    nature: personale.nature ?? null,
  },
  reasonsForLargeGaps: perche,
  mandatedAndConsortiumConstraints: vincoli,
};

const gapsExport = {
  schemaVersion: "1.0.0",
  project: "stato-finanziario-di-lugano",
  sourcesAsOf: starsData.sourcesAsOf ?? null,
  license: "CC-BY-4.0",
  note: "Structured specification of data gaps documented in src/missing.json. No missing values are fabricated; holders and expected publication windows are listed for contributors, journalists, researchers, and businesses.",
  gapCount: missingRaw.length,
  items: missingRaw.map((g) => {
    const extra = GAP_ENRICHMENT[g.issue] ?? {
      slug: `gap-${g.issue}`,
      missingFields: [],
      expectedReleaseWindow: "Unscheduled",
      commercialRelevance: "unknown",
      decisionUseCases: [],
      foiTemplate: { it: "", en: "" },
    };
    return {
      issue: g.issue,
      slug: extra.slug,
      title: g.title,
      question: g.question,
      holder: g.holder,
      have: g.have,
      missing: g.missing,
      missingFields: extra.missingFields,
      expectedReleaseWindow: extra.expectedReleaseWindow,
      commercialRelevance: extra.commercialRelevance,
      decisionUseCases: extra.decisionUseCases,
      foiTemplate: extra.foiTemplate,
    };
  }),
};

const schemaExport = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://nslotus.github.io/stato-finanziario-di-lugano/data/agent/schema.json",
  title: "Stato finanziario di Lugano — Agent Data Contract",
  type: "object",
  description: "Schemas for docs/data/agent/catalog.json and docs/data/agent/gaps.json.",
  $defs: {
    bilingualText: {
      type: "object",
      required: ["it", "en"],
      properties: {
        it: { type: "string" },
        en: { type: "string" },
      },
    },
    spendingLine: {
      type: "object",
      required: ["code", "sectorCode", "label", "unit", "year", "budget2025", "actual2025", "gap2025", "sourcePages"],
      properties: {
        code: { type: "string" },
        sectorCode: { type: "string" },
        label: { type: "string" },
        unit: { const: "mio CHF" },
        year: { type: "integer" },
        budget2025: { type: ["number", "null"] },
        actual2025: { type: ["number", "null"] },
        gap2025: { type: ["number", "null"] },
        gapPct2025: { type: ["number", "null"] },
        revenueBudget2025: { type: ["number", "null"] },
        revenueActual2025: { type: ["number", "null"] },
        netActual2025: { type: ["number", "null"] },
        sourcePages: {
          type: "object",
          properties: {
            budget: { type: ["integer", "null"] },
            actual: { type: ["integer", "null"] },
          },
        },
      },
    },
    gapItem: {
      type: "object",
      required: ["issue", "slug", "title", "question", "holder", "have", "missing", "missingFields", "expectedReleaseWindow", "commercialRelevance", "decisionUseCases", "foiTemplate"],
      properties: {
        issue: { type: "integer" },
        slug: { type: "string" },
        title: { $ref: "#/$defs/bilingualText" },
        question: { $ref: "#/$defs/bilingualText" },
        holder: { $ref: "#/$defs/bilingualText" },
        have: { $ref: "#/$defs/bilingualText" },
        missing: { $ref: "#/$defs/bilingualText" },
        missingFields: { type: "array", items: { type: "string" } },
        expectedReleaseWindow: { type: "string" },
        commercialRelevance: { type: "string", enum: ["low", "medium", "high", "very_high", "unknown"] },
        decisionUseCases: { type: "array", items: { type: "string" } },
        foiTemplate: { $ref: "#/$defs/bilingualText" },
      },
    },
  },
  properties: {
    schemaVersion: { type: "string" },
    project: { const: "stato-finanziario-di-lugano" },
    sourcesAsOf: { type: ["string", "null"] },
    summary: { type: "object" },
    spendingLines2025: {
      type: "object",
      properties: {
        items: { type: "array", items: { $ref: "#/$defs/spendingLine" } },
      },
    },
    indicators: { type: "array" },
    reasonsForLargeGaps: { type: "object" },
    mandatedAndConsortiumConstraints: { type: "object" },
    items: { type: "array", items: { $ref: "#/$defs/gapItem" } },
  },
};

const llmsTxt = `# Stato finanziario di Lugano

> Independent, open-source, bilingual (IT/EN) financial dataset for the City of Lugano (Ticino, Switzerland). Every figure is extracted by code from archived public documents in \`sources/\` with SHA-256 verification and dual-reader PDF checks. No numbers are invented or estimated to fill unpublished gaps.

## Licenses
- Code: MIT (\`LICENSE\`)
- Data & texts: CC BY 4.0 (\`LICENSE-DATA.md\`) — credit *nslotus, Stato finanziario di Lugano*, and original publishers.
- Archived PDFs/spreadsheets in \`sources/\`: remain under their publishers' terms.

## Machine-Readable Endpoints (static, no auth, no rate limits)
- [data/agent/catalog.json](data/agent/catalog.json): ${spendingLines.length} spending lines (2025 budget vs. actual, gap, revenue, page citations), ${starsData.stars.length} sourced indicators (contracts, investment pipeline, unspent credits, assets to sell, real estate, economy, taxes, schools, transport, safety, health, culture, social), City explanations for large gaps (\`reasonsForLargeGaps\`), cantonal/consortium constraints (\`mandatedAndConsortiumConstraints\`), department summaries, and staff counts.
- [data/agent/gaps.json](data/agent/gaps.json): ${missingRaw.length} documented structural data gaps with holders, missing field identifiers, expected release windows, commercial/decision relevance, and IT/EN FOI request templates.
- [data/agent/calendar.json](data/agent/calendar.json): Upcoming budget, accounts, and statistical release milestones derived from \`FUTURE_REMINDER.md\`.
- [calendar.ics](calendar.ics): Subscribable RFC 5545 iCalendar feed with built-in alarm reminders (zero accounts, zero tracking).
- [data/agent/programs.json](data/agent/programs.json): ${programsRaw.length} repo-verified public programs, subsidies, training services, and initiatives linked to official \`.ch\` URLs and budget lines.
- [programs.html](programs.html): Interactive bilingual browser view of the verified programs and the 7 documented data gaps (with FOI/LTrasp drafts).
- [data/agent/schema.json](data/agent/schema.json): JSON Schema (draft 2020-12) for the agent data contract.
- [data/tax.js](data/tax.js): Municipal tax allocation model, tax multipliers, and net-cost shares across lines (\`window.TAX\`).

## Units & Conventions
- Currency: CHF. Most spending lines and indicator values are in \`mio CHF\` (millions of Swiss francs); always check each item's \`unit\` field.
- Gap sign convention: \`gap2025 = actual2025 - budget2025\` (positive = spent more than budgeted; negative = spent less than budgeted).
- Tone: factual and non-judgmental. Check original archived sources before relying on a figure for legal or financial decisions.

## Local Tools (zero dependencies, read-only)
Run from the repository root (add \`--json\` for machine-readable output):
- \`node tools/explore.mjs summary --json\`
- \`node tools/explore.mjs lines --over --sort gap --limit 10 --json\`
- \`node tools/explore.mjs contracts --json\`
- \`node tools/explore.mjs investments --json\`
- \`node tools/explore.mjs real-estate --json\`
- \`node tools/explore.mjs business --json\`
- \`node tools/explore.mjs tax 4000 --json\`
- \`node tools/explore.mjs brief --json\`
- \`node tools/explore.mjs calendar --json\`
- \`node tools/explore.mjs programs --for residents --json\`
- \`node tools/explore.mjs search "edilizi" --json\`
- \`node tools/explore.mjs gaps --json\`
- \`node tools/diff.mjs docs/data/agent/catalog.json <new-catalog.json> --json\` (year-over-year diff)
- \`node tools/mcp.mjs\` (read-only stdio MCP server exposing 7 tools)

## Public Contributions & Issue Flagging
- Flag a missing dataset or FOI response via GitHub Issue template \`.github/ISSUE_TEMPLATE/data-gap.yml\`.
- Suggest or correct an official grant/program link via \`.github/ISSUE_TEMPLATE/program-link.yml\`.
- Automated weekly release watcher (\`.github/workflows/watch-releases.yml\`) only opens deduplicated maintainer Issues; it never auto-commits unverified data.

## Verification
- Sources as of: ${starsData.sourcesAsOf ?? "unknown"}
- Full offline verification: \`npm run verify\` and \`npm run verify:selftest\`
`;

const programsExport = {
  schemaVersion: "1.0.0",
  project: "stato-finanziario-di-lugano",
  sourcesAsOf: starsData.sourcesAsOf ?? null,
  license: "CC-BY-4.0",
  note: "Repo-verified public programs, subsidies, training services, and initiatives linked to official URLs from sources/MANIFEST.json and repository budget lines. Always verify current eligibility and deadlines on the official source.",
  programCount: programsRaw.length,
  items: programsRaw,
};

writeFile("docs/data/agent/catalog.json", `${JSON.stringify(catalogExport, null, 2)}\n`);
writeFile("docs/data/agent/gaps.json", `${JSON.stringify(gapsExport, null, 2)}\n`);
writeFile("docs/data/agent/programs.json", `${JSON.stringify(programsExport, null, 2)}\n`);
writeFile("docs/data/agent/schema.json", `${JSON.stringify(schemaExport, null, 2)}\n`);
// Classic-script bundle so static CSP-locked pages (no fetch()) can load programs, gaps, and decision snapshots directly.
const OPPORTUNITY_IDS = [
  "economia.commesse",
  "finanze.piano-investimenti",
  "finanze.piano-rivalorizzazioni",
  "finanze.piano-debito",
  "economia.transazioni",
  "economia.sfitto",
  "finanze.imposte-pg",
  "economia.utile-pg",
  "economia.pg-senza-utile",
  "economia.forme-giuridiche",
  "economia.addetti",
];
const opportunities = OPPORTUNITY_IDS.map((id) => {
  const st = starsData.stars.find((s) => s.id === id);
  if (!st) return null;
  const hbars = (st.detail ?? []).filter((d) => Array.isArray(d.chart?.data)).map((d) => ({
    title: d.title,
    unit: d.chart.unit ?? st.unit,
    data: d.chart.data.map((row) => ({ label: row.label, value: row.value })),
  }));
  return {
    id: st.id,
    label: st.label,
    value: st.value,
    unit: st.unit,
    year: st.year,
    source: st.source?.ref ?? st.source?.title ?? null,
    charts: hbars,
  };
}).filter(Boolean);
const agentUiJs = `window.AGENT_UI = ${JSON.stringify({ sourcesAsOf: starsData.sourcesAsOf ?? null, programs: programsExport.items, gaps: gapsExport.items, opportunities })};\n`;
writeFile("docs/data/agent-ui.js", agentUiJs);
// Stamp deterministic content-hash cache-buster in docs/programs.html so mobile browsers always fetch fresh data after a deploy.
const agentUiHash = crypto.createHash("sha256").update(agentUiJs).digest("hex").slice(0, 8);
const progHtmlPath = path.join(ROOT, "docs/programs.html");
const progHtml = fs.readFileSync(progHtmlPath, "utf8");
const progHtmlUpdated = progHtml.replace(
  /<script src="data\/agent-ui\.js(?:\?v=[0-9a-f]+)?"><\/script>/,
  `<script src="data/agent-ui.js?v=${agentUiHash}"></script>`
);
if (progHtmlUpdated !== progHtml) fs.writeFileSync(progHtmlPath, progHtmlUpdated, "utf8");
writeFile("docs/llms.txt", llmsTxt);
execFileSync(process.execPath, [path.join(ROOT, "tools/build-calendar.mjs")], { cwd: ROOT, stdio: "inherit" });

console.log(
  `Exported agent data: ${spendingLines.length} lines, ${starsData.stars.length} indicators, ${missingRaw.length} data gaps, ${programsRaw.length} programs -> docs/data/agent/ & docs/llms.txt`
);
