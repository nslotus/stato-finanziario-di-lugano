// Zero-dependency stdio MCP (Model Context Protocol, JSON-RPC 2.0) server.
// Exposes strictly read-only tools over verified local Lugano financial data:
//   - docs/data/agent/catalog.json
//   - docs/data/agent/gaps.json
//   - docs/data/agent/calendar.json (optional, if present)
//   - docs/data/agent/programs.json (optional, if present)
//   - docs/data/tax.json
//   - docs/assets/tax-calc.js
//
// No network access. No file writes. Stdout carries JSON-RPC 2.0 messages only.
//
// Usage:
//   node tools/mcp.mjs

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import readline from "node:readline";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SERVER_INFO = {
  name: "stato-finanziario-di-lugano",
  version: "1.0.0",
};
const DEFAULT_PROTOCOL_VERSION = "2024-11-05";

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const readJsonIfExists = (rel) => {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, "utf8"));
};
const pickText = (v) => (typeof v === "string" ? v : v && typeof v === "object" ? v.en || v.it || "" : "");

// Load verified local datasets once at startup (read-only).
const catalog = readJson("docs/data/agent/catalog.json");
const gapsData = readJson("docs/data/agent/gaps.json");
const loadTax = () => {
  const jsonPath = path.join(ROOT, "docs/data/tax.json");
  if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "docs/data/tax.js"), "utf8"), ctx);
  return ctx.window.TAX;
};
const taxData = loadTax();
const calendarData = readJsonIfExists("docs/data/agent/calendar.json");
const programsData = readJsonIfExists("docs/data/agent/programs.json");
const { parseAmount, allocate } = require(path.join(ROOT, "docs/assets/tax-calc.js"));

const spendingLines = Array.isArray(catalog.spendingLines2025?.items) ? catalog.spendingLines2025.items : [];
const indicators = Array.isArray(catalog.indicators) ? catalog.indicators : [];
const gapItems = Array.isArray(gapsData.items) ? gapsData.items : [];

const TOOLS = [
  {
    name: "lugano_summary",
    description:
      "Return a high-level summary of the City of Lugano 2025 budget vs. actuals, tax multiplier, top over/under-budget lines, key commercial indicators, and dataset availability.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "lugano_lines",
    description:
      "Filter and sort Lugano's 72 municipal spending lines (2025, mio CHF) with source page references.",
    inputSchema: {
      type: "object",
      properties: {
        sector: {
          type: "string",
          description: "Optional functional sector digit (0 through 9).",
        },
        over: {
          type: "boolean",
          description: "If true, keep only lines over budget (actual > budget).",
        },
        under: {
          type: "boolean",
          description: "If true, keep only lines under budget (actual < budget).",
        },
        minGap: {
          type: "number",
          description: "Minimum absolute gap in mio CHF (|actual - budget| >= minGap).",
        },
        sort: {
          type: "string",
          enum: ["gap", "abs-gap", "actual", "budget", "pct", "code"],
          description: "Sort order (default: abs-gap).",
        },
        limit: {
          type: "number",
          description: "Maximum number of lines to return (default: 20, 0 for all).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "lugano_indicator",
    description:
      "Look up sourced Lugano indicators by exact/partial id or keyword search across label, constellation, and description. Includes source provenance.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Exact or partial indicator id (e.g. 'economia.commesse', 'finanze.piano-investimenti').",
        },
        keyword: {
          type: "string",
          description: "Keyword to search across id, constellation, label, and about text.",
        },
        limit: {
          type: "number",
          description: "Maximum number of matching indicators to return (default: 10).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "lugano_tax_allocate",
    description:
      "Allocate a Lugano municipal tax amount (CHF) across functional sectors or individual spending lines using the repository's pure tax-calc.js calculator.",
    inputSchema: {
      type: "object",
      properties: {
        amountChf: {
          type: ["number", "string"],
          description: "Municipal tax amount in CHF (e.g. 5000 or \"5'000.00\").",
        },
        basis: {
          type: "string",
          enum: ["net", "gross"],
          description: "Allocation basis: 'net' (after line revenue, default) or 'gross'.",
        },
        level: {
          type: "string",
          enum: ["functions", "lines"],
          description: "Breakdown level: 'functions' (10 sectors, default) or 'lines' (72 lines).",
        },
        limit: {
          type: "number",
          description: "Optional maximum number of rows to return.",
        },
      },
      required: ["amountChf"],
      additionalProperties: false,
    },
  },
  {
    name: "lugano_gaps",
    description:
      "List documented data gaps and FOI templates from gaps.json, optionally filtered by issue number or holder.",
    inputSchema: {
      type: "object",
      properties: {
        issue: {
          type: ["number", "string"],
          description: "Optional issue number (1..7).",
        },
        holder: {
          type: "string",
          description: "Optional case-insensitive substring match against the data holder.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "lugano_calendar",
    description:
      "Return upcoming municipal budget, account, and reporting milestones if docs/data/agent/calendar.json is present.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "lugano_programs",
    description:
      "Return verified municipal programs if docs/data/agent/programs.json is present.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

const handleSummary = () => {
  const byGapDesc = [...spendingLines].sort((a, b) => (b.gap2025 ?? 0) - (a.gap2025 ?? 0));
  const byGapAsc = [...spendingLines].sort((a, b) => (a.gap2025 ?? 0) - (b.gap2025 ?? 0));
  const pickInd = (id) => {
    const s = indicators.find((x) => x.id === id);
    return s
      ? { id: s.id, label: pickText(s.label), value: s.value, unit: s.unit, year: s.year, source: s.source ?? null }
      : null;
  };
  return {
    project: catalog.project,
    municipality: catalog.municipality,
    sourcesAsOf: catalog.sourcesAsOf ?? null,
    currency: catalog.currency ?? "CHF",
    unit: catalog.defaultUnit ?? "mio CHF",
    summary: catalog.summary ?? null,
    topOverBudget: byGapDesc.slice(0, 5),
    topUnderBudget: byGapAsc.slice(0, 5),
    keyIndicators: {
      contracts2025: pickInd("economia.commesse"),
      plannedInvestments: pickInd("finanze.piano-investimenti"),
      unspentInvestmentCredit: pickInd("finanze.opere"),
    },
    dataGapCount: gapItems.length,
    optionalDatasets: {
      calendarAvailable: calendarData !== null,
      programsAvailable: programsData !== null,
    },
  };
};

const handleLines = (args = {}) => {
  let rows = [...spendingLines];
  if (args.sector !== undefined && args.sector !== null && String(args.sector) !== "") {
    const s = String(args.sector);
    rows = rows.filter((r) => String(r.sectorCode ?? String(r.code).slice(0, 1)) === s);
  }
  if (args.over === true) rows = rows.filter((r) => (r.gap2025 ?? 0) > 0);
  if (args.under === true) rows = rows.filter((r) => (r.gap2025 ?? 0) < 0);
  if (typeof args.minGap === "number" && Number.isFinite(args.minGap)) {
    rows = rows.filter((r) => Math.abs(r.gap2025 ?? 0) >= args.minGap);
  }

  const sortKey = args.sort ?? "abs-gap";
  const comparators = {
    gap: (a, b) => (b.gap2025 ?? 0) - (a.gap2025 ?? 0),
    "abs-gap": (a, b) => Math.abs(b.gap2025 ?? 0) - Math.abs(a.gap2025 ?? 0),
    actual: (a, b) => (b.actual2025 ?? 0) - (a.actual2025 ?? 0),
    budget: (a, b) => (b.budget2025 ?? 0) - (a.budget2025 ?? 0),
    pct: (a, b) => Math.abs(b.gapPct2025 ?? 0) - Math.abs(a.gapPct2025 ?? 0),
    code: (a, b) => String(a.code).localeCompare(String(b.code)),
  };
  rows.sort(comparators[sortKey] ?? comparators["abs-gap"]);

  const limit = args.limit === undefined ? 20 : Number(args.limit);
  const sliced = Number.isFinite(limit) && limit > 0 ? rows.slice(0, limit) : rows;
  return {
    unit: catalog.defaultUnit ?? "mio CHF",
    sort: sortKey,
    totalMatched: rows.length,
    count: sliced.length,
    items: sliced,
  };
};

const handleIndicator = (args = {}) => {
  const idQuery = typeof args.id === "string" ? args.id.trim().toLowerCase() : "";
  const kwQuery = typeof args.keyword === "string" ? args.keyword.trim().toLowerCase() : "";
  const limit = args.limit === undefined ? 10 : Number(args.limit);

  if (!idQuery && !kwQuery) {
    return {
      isError: true,
      payload: { error: "Provide either 'id' or 'keyword' to look up an indicator." },
    };
  }

  let matches = [];
  if (idQuery) {
    const exact = indicators.find((s) => String(s.id).toLowerCase() === idQuery);
    if (exact) {
      matches = [exact];
    } else {
      matches = indicators.filter((s) => String(s.id).toLowerCase().includes(idQuery));
    }
  } else {
    matches = indicators.filter((s) =>
      `${s.id} ${s.constellation ?? ""} ${pickText(s.label)} ${pickText(s.about)}`.toLowerCase().includes(kwQuery)
    );
  }

  const sliced = Number.isFinite(limit) && limit > 0 ? matches.slice(0, limit) : matches;
  const detailed = sliced.length === 1;
  return {
    totalMatched: matches.length,
    count: sliced.length,
    items: sliced.map((s) =>
      detailed
        ? s
        : {
            id: s.id,
            constellation: s.constellation ?? null,
            label: s.label,
            about: s.about,
            value: s.value,
            unit: s.unit,
            year: s.year,
            area: s.area ?? null,
            kind: s.kind ?? null,
            source: s.source ?? null,
          }
    ),
  };
};

const handleTaxAllocate = (args = {}) => {
  const raw = args.amountChf;
  const parsed = parseAmount(raw);
  if (parsed.error) {
    return {
      isError: true,
      payload: { error: `Invalid amountChf "${raw}": ${parsed.error}` },
    };
  }

  const basis = args.basis ?? taxData.allocation?.default ?? "net";
  if (basis !== "net" && basis !== "gross") {
    return {
      isError: true,
      payload: { error: `Invalid basis "${basis}". Must be "net" or "gross".` },
    };
  }

  const level = args.level ?? "functions";
  if (level !== "functions" && level !== "lines") {
    return {
      isError: true,
      payload: { error: `Invalid level "${level}". Must be "functions" or "lines".` },
    };
  }

  const res = allocate(parsed.value, taxData, { basis, level });
  const labelMap = new Map(
    (level === "functions" ? taxData.functions ?? [] : taxData.lines ?? []).map((x) => [x.code, pickText(x.name ?? x.label ?? "")])
  );
  if (level === "lines") {
    for (const l of spendingLines) {
      if (!labelMap.get(l.code)) labelMap.set(l.code, pickText(l.label));
    }
  }

  const rows = res.rows.map((r) => ({ ...r, label: labelMap.get(r.code) ?? r.code }));
  const limit = args.limit === undefined ? 0 : Number(args.limit);
  const shown = Number.isFinite(limit) && limit > 0 ? rows.slice(0, limit) : rows;

  return {
    amountChf: parsed.value,
    totalAllocatedChf: res.total,
    mandatedChf: res.mandatedChf,
    basis: res.basis,
    level: res.level,
    year: taxData.year ?? null,
    multiplier: taxData.multiplier ?? null,
    rowCount: rows.length,
    rows: shown,
  };
};

const handleGaps = (args = {}) => {
  let rows = [...gapItems];
  if (args.issue !== undefined && args.issue !== null && String(args.issue) !== "") {
    rows = rows.filter((g) => String(g.issue) === String(args.issue));
  }
  if (typeof args.holder === "string" && args.holder.trim() !== "") {
    const h = args.holder.trim().toLowerCase();
    rows = rows.filter((g) => pickText(g.holder).toLowerCase().includes(h));
  }
  return {
    sourcesAsOf: gapsData.sourcesAsOf ?? null,
    count: rows.length,
    items: rows,
  };
};

const handleCalendar = () => {
  if (!calendarData) {
    return {
      available: false,
      path: "docs/data/agent/calendar.json",
      message: "calendar.json is not present in this snapshot.",
    };
  }
  return {
    available: true,
    path: "docs/data/agent/calendar.json",
    data: calendarData,
  };
};

const handlePrograms = () => {
  if (!programsData) {
    return {
      available: false,
      path: "docs/data/agent/programs.json",
      message: "programs.json is not present in this snapshot.",
    };
  }
  return {
    available: true,
    path: "docs/data/agent/programs.json",
    data: programsData,
  };
};

const TOOL_HANDLERS = {
  lugano_summary: handleSummary,
  lugano_lines: handleLines,
  lugano_indicator: handleIndicator,
  lugano_tax_allocate: handleTaxAllocate,
  lugano_gaps: handleGaps,
  lugano_calendar: handleCalendar,
  lugano_programs: handlePrograms,
};

const send = (msg) => {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
};

const sendError = (id, code, message, data) => {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  send({ jsonrpc: "2.0", id, error: err });
};

const handleMessage = (msg) => {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    sendError(msg && "id" in msg ? msg.id : null, -32600, "Invalid Request");
    return;
  }

  const isNotification = !("id" in msg) || msg.id === undefined;
  const { id, method, params } = msg;

  // Notifications must never receive a reply.
  if (method === "notifications/initialized" || isNotification) {
    return;
  }

  switch (method) {
    case "initialize": {
      const requested = typeof params?.protocolVersion === "string" ? params.protocolVersion : DEFAULT_PROTOCOL_VERSION;
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: requested,
          capabilities: {
            tools: {},
          },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    case "ping": {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    case "tools/list": {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOLS,
        },
      });
      return;
    }

    case "tools/call": {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      if (typeof toolName !== "string" || !Object.prototype.hasOwnProperty.call(TOOL_HANDLERS, toolName)) {
        sendError(id, -32602, `Unknown tool: ${String(toolName)}`);
        return;
      }
      if (toolArgs !== null && (typeof toolArgs !== "object" || Array.isArray(toolArgs))) {
        sendError(id, -32602, "Tool arguments must be an object.");
        return;
      }
      try {
        const result = TOOL_HANDLERS[toolName](toolArgs);
        if (result && result.isError && "payload" in result) {
          send({
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(result.payload, null, 2) }],
              isError: true,
            },
          });
        } else {
          send({
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
              isError: false,
            },
          });
        }
      } catch (err) {
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify({ error: err.message }) }],
            isError: true,
          },
        });
      }
      return;
    }

    default: {
      sendError(id, -32601, `Method not found: ${method}`);
    }
  }
};

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    sendError(null, -32700, "Parse error", err.message);
    return;
  }
  handleMessage(parsed);
});
