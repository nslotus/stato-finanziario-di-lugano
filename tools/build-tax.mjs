// Build data/tax.js (window.TAX) from the site's built data/data.js. No dependencies. Node >= 18.
//   node tools/build-tax.mjs <path-to-site-root> [out-dir]
// Example (Windows PowerShell):  node tools/build-tax.mjs . data
// It never edits data.js; it only reads it. Re-run when the new consuntivo is loaded into data.js.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.argv[2] ?? ".");
const outDir = path.resolve(process.argv[3] ?? path.join(root, "data"));
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "data", "data.js"), "utf8"), ctx);
const { D, EN } = ctx.window.CIELO;

// ---- constants taken from the City's accounts (Messaggio municipale no. 12700, Consuntivo 2025) ----
const GETTITO = 258.0;            // CHF mio, tax yield at PF 77% / PG 82%  (accounts p. 12, p. 57; budget p. 47)
const FABBISOGNO_OFFICIAL = 234.26508308; // CHF mio, "Fabbisogno" total, accounts p. 40 (234'265'083.08)
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

// ---- per-line numbers ----
// Revenue of line 910 contains the tax yield (the accounts book it there); take it out, it is what the calculator spreads.
const lines = D.lines.map((l) => {
  const revenue = l.rc25 - (l.code === "910" ? GETTITO : 0);
  return { l, cost: l.c25, revenue, net: l.c25 - revenue };
});
const costTotal = lines.reduce((s, x) => s + x.cost, 0);
const fabbisogno = lines.reduce((s, x) => s + x.net, 0);
const pool = lines.filter((x) => x.net > 0).reduce((s, x) => s + x.net, 0);        // sum of positive net costs
const offsets = lines.filter((x) => x.net < 0).reduce((s, x) => s + x.net, 0);     // negative
if (Math.abs(fabbisogno - FABBISOGNO_OFFICIAL) > 1e-6) throw new Error(`fabbisogno ${fabbisogno} != official ${FABBISOGNO_OFFICIAL}`);

// shares rounded to 8 dp; the residue goes to the largest line so that each basis sums to exactly 1
function shares(values) {
  const tot = values.reduce((s, v) => s + v, 0);
  const sh = values.map((v) => round(v / tot, 8));
  const resid = round(1 - sh.reduce((s, v) => s + v, 0), 8);
  sh[sh.indexOf(Math.max(...sh))] = round(Math.max(...sh) + resid, 8);
  return sh;
}
const netShares = shares(lines.map((x) => (x.net > 0 ? x.net : 0)));
const grossShares = shares(lines.map((x) => x.cost));

const groupBy = Object.fromEntries(D.groups.map((g) => [g.code, g]));
const fnBy = Object.fromEntries(D.fns.map((f) => [f.code, f]));
const trL = (it) => ({ it, en: EN[it] ?? it });

// lines whose name misleads; the site already explains them (why.computed), carry that sentence along
const NOTE_CODES = ["990", "710", "022"];
const outLines = lines.map((x, i) => ({
  code: x.l.code,
  fn: x.l.code[0],
  group: x.l.code.slice(0, 2),
  label: trL(x.l.label),
  costMio: round(x.cost, 6),
  revenueMio: round(x.revenue, 6),
  netMio: round(x.net, 6),
  shareNet: netShares[i],
  shareGross: grossShares[i],
  mandate: x.l.cant ? { kind: x.l.cant.kind, basis: x.l.cant.basis } : null,
  page: x.l.pagesC,
  hash: `settore/${x.l.code}`,
  ...(NOTE_CODES.includes(x.l.code) && x.l.why?.computed ? { note: x.l.why.computed } : {}),
}));

const outFns = D.fns.map((f) => {
  const ls = outLines.filter((l) => l.fn === f.code);
  const sum = (k) => round(ls.reduce((s, l) => s + l[k], 0), 8);
  return {
    code: f.code, name: f.name, hash: `settore/${f.code}`,
    costMio: round(ls.reduce((s, l) => s + l.costMio, 0), 6),
    netPositiveMio: round(ls.filter((l) => l.netMio > 0).reduce((s, l) => s + l.netMio, 0), 6),
    shareNet: sum("shareNet"), shareGross: sum("shareGross"),
    shareNetMandated: round(ls.filter((l) => l.mandate).reduce((s, l) => s + l.shareNet, 0), 8),
  };
});
const outGroups = D.groups.map((g) => ({ code: g.code, fn: g.code[0], label: trL(g.label) }));
const mandatedShare = round(outLines.filter((l) => l.mandate).reduce((s, l) => s + l.shareNet, 0), 6);

// ---- the Ticino cantonal tariff 2025 (for the optional estimator). Source: Bollettino ufficiale delle leggi n. 36, 8.11.2024, pp. 274-275 (Art. 35) ----
// [upTo, ratePercentOfCategory, taxDueAtUpTo]; first row: rate applies to the whole income up to 12'500; later rows to the slice above the previous upTo.
const A = [[12500, 0.16, 20.0], [17400, 5.232, 276.4], [20800, 5.949, 478.65], [26000, 3.923, 682.65], [30100, 7.499, 990.1], [39900, 9.461, 1917.25], [52700, 10.377, 3245.5], [58100, 10.988, 3838.85], [73000, 11.8, 5597.05], [91400, 11.597, 7730.95], [113900, 12.47, 10536.6], [227800, 13.08, 25435.0], [380600, 14.04, 46888.1], [null, 14.5, null]];
const B = [[20400, 0.145, 29.6], [24800, 3.923, 202.25], [28200, 4.36, 350.5], [33100, 2.616, 478.65], [42300, 3.923, 839.6], [47800, 6.54, 1199.3], [60600, 7.848, 2203.85], [79800, 10.116, 4146.05], [90400, 11.074, 5319.9], [122600, 12.645, 9391.45], [141000, 12.034, 11605.7], [183200, 12.906, 17052.1], [227800, 13.777, 23196.85], [303900, 14.302, 34080.35], [761400, 14.65, 101102.5], [null, 14.5, null]];
const W = [[200000, 1.0, 200.0], [280000, 2.0, 360.0], [700000, 2.5, 1410.0], [1380000, 3.0, 3450.0], [null, 2.5, null]];   // per mille; Art. 49 LT (ESTV Foglio cantonale TI, Sept. 2025)
const tariffRows = (t) => t.map(([upTo, rate, taxAtUpTo]) => ({ upTo, rate, taxAtUpTo }));
// consistency check of the transcription: each anchor should equal previous anchor + slice * rate (within rate rounding)
for (const [name, t, div] of [["A", A, 100], ["B", B, 100], ["W", W, 1000]]) {
  for (let i = 1; i < t.length - 1; i++) {
    const calc = t[i - 1][2] + (t[i][0] - t[i - 1][0]) * (t[i][1] / div);
    const tol = (t[i][0] - t[i - 1][0]) * 0.00002 + 0.1;
    if (Math.abs(calc - t[i][2]) > tol) throw new Error(`tariff ${name} row ${i}: ${calc} vs ${t[i][2]}`);
  }
}

const TAX = {
  schemaVersion: 1,
  dataVersion: "2025.1",
  year: 2025,
  currency: "CHF",
  generatedAt: new Date().toISOString().slice(0, 10),
  multiplier: {
    year: 2025, pf: 77, pg: 82,
    next: { year: 2026, pf: 80, pg: 85 },
    basisIt: "Imposta comunale = imposta cantonale base × moltiplicatore. Nel 2025 il moltiplicatore di Lugano è 77% per le persone fisiche e 82% per le giuridiche.",
    basisEn: "Municipal tax = cantonal base tax × multiplier. In 2025 Lugano's multiplier is 77% for individuals and 82% for companies.",
    sources: ["preventivo2025", "consuntivo2025", "dcMoltiplicatori", "cs2026"],
  },
  taxBase: {
    gettitoMio: GETTITO, gettitoPfMio: 209.0, gettitoPgMio: 49.0,
    fabbisognoMio: round(fabbisogno, 6),
    costTotalMio: round(costTotal, 6),
    avanzoMio: round(GETTITO - fabbisogno, 6),
    sources: ["consuntivo2025"],
  },
  allocation: {
    default: "net",
    bases: {
      net: {
        poolMio: round(pool, 6), offsetsMio: round(offsets, 6),
        formulaIt: "quota della riga = (costi − ricavi propri della riga) / somma dei costi netti positivi; le righe che incassano più di quanto costano non ricevono quota",
        formulaEn: "line share = (line costs − line's own revenue) / sum of positive net costs; lines that earn more than they cost get no share",
      },
      gross: {
        poolMio: round(costTotal, 6),
        formulaIt: "quota della riga = costi della riga / costi totali (come «Il tuo franco», ma per riga)",
        formulaEn: "line share = line costs / total costs (like “Your franc”, but per line)",
      },
    },
    mandatedShareOfNet: mandatedShare,
  },
  functions: outFns,
  groups: outGroups,
  lines: outLines,
  estimator: {
    status: "experimental", year: 2025,
    cantonalMultiplierPct: 100,
    incomeRoundTo: 100, wealthRoundTo: 1000,
    exemptIncome: { A: 12500, B: 20400 }, exemptWealth: 200000,
    scales: { A: tariffRows(A), B: tariffRows(B), wealthPerMille: tariffRows(W) },
    sources: ["bu36_2024", "estvTI"],
  },
  sources: {
    consuntivo2025: { publisher: "Città di Lugano", title: "Messaggio municipale no. 12700, Consuntivo 2025 (23 aprile 2026)", url: "https://www.lugano.ch/dam/jcr:ba72012d-214d-44e7-b29c-f94db736fe98/20260423-consuntivo-2025-messaggio.pdf", pages: "12, 40, 47, 50, 57, 238-241", note: "gettito 258.0 (pp. 12, 57); fabbisogno 234'265'083.08 (p. 40); moltiplicatore PF 77% / PG 82% (pp. 13, 57)" },
    preventivo2025: { publisher: "Città di Lugano", title: "Messaggio municipale no. 12068, Preventivo 2025", url: "https://www.lugano.ch/dam/jcr:e41cc168-7d55-48fe-ae68-48517ff418aa/messaggio-preventivo-2025.pdf", pages: "47, 205", note: "§5.2 fissazione del moltiplicatore 2025 (p. 47); risoluzione (p. 205)" },
    dcMoltiplicatori: { publisher: "Repubblica e Cantone Ticino, Divisione delle contribuzioni", title: "Moltiplicatori d'imposta comunali", url: "https://www4.ti.ch/dfe/dc/sportello/moltiplicatori-comunali", pages: "", note: "Lugano 2025: PF 77 / PG 82; 2026: PF 80 / PG 85; imposta comunale = moltiplicatore × imposta cantonale base" },
    cs2026: { publisher: "Città di Lugano", title: "Comunicato stampa 23.10.2025: Preventivo 2026 e Piano finanziario 2026-2033", url: "https://www.lugano.ch/dam/jcr:0a793cce-fba0-4c83-b596-e65560732832/20251023-cs-preventivo-2026-piano-finanziario-2026-2033.pdf", pages: "", note: "moltiplicatore 2026 PF 80%, PG 85%" },
    bu36_2024: { publisher: "Repubblica e Cantone Ticino", title: "Bollettino ufficiale delle leggi n. 36, 8 novembre 2024: Decreto esecutivo concernente l'imposizione delle persone fisiche valido per il periodo fiscale 2025 (Art. 35 LT)", url: "https://www4.ti.ch/fileadmin/DFE/DC/DOC-TRIBUTARIA/2025/D-BU_036-DE_Imposizione_PF_2025.pdf", pages: "274-275", note: "scale dell'imposta sul reddito 2025" },
    estvTI: { publisher: "Amministrazione federale delle contribuzioni (ESTV/AFC)", title: "Foglio cantonale TI (stato settembre 2025)", url: "https://www.estv.admin.ch/dam/fr/sd-web/3a0uXxSoTvU5/ti-it.pdf", pages: "", note: "Art. 49 LT, imposta sulla sostanza; Art. 49a freno fiscale" },
  },
  strings: {
    it: { title: "Le mie imposte", unit: "CHF" },
    en: { title: "My taxes", unit: "CHF" },
  },
  version: { schema: 1, data: "2025.1", method: 1 },
};

// A re-run that recomputes the same payload keeps generatedAt, so npm run verify stays byte-identical.
{
  const prevFile = path.join(outDir, "tax.js");
  if (fs.existsSync(prevFile)) {
    const c = { window: {} };
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(prevFile, "utf8"), c);
    const prev = c.window.TAX;
    if (prev && typeof prev === "object") {
      const { generatedAt: prevAt, ...prevRest } = prev;
      const { generatedAt: _nextAt, ...nextRest } = TAX;
      if (typeof prevAt === "string" && JSON.stringify(prevRest) === JSON.stringify(nextRest)) TAX.generatedAt = prevAt;
    }
  }
}

fs.mkdirSync(outDir, { recursive: true });
const js = `// Generated by tools/build-tax.mjs from data/data.js. Do not edit by hand.\nwindow.TAX = ${JSON.stringify(TAX)};\n`;
fs.writeFileSync(path.join(outDir, "tax.js"), js);
fs.writeFileSync(path.join(outDir, "tax.json"), JSON.stringify(TAX, null, 2) + "\n");

// ---- checks ----
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const ok = (c, m) => { if (!c) throw new Error("CHECK FAILED: " + m); };
ok(Math.abs(sum(outLines, (l) => l.shareNet) - 1) < 1e-9, "net shares sum to 1");
ok(Math.abs(sum(outLines, (l) => l.shareGross) - 1) < 1e-9, "gross shares sum to 1");
ok(Math.abs(sum(outFns, (f) => f.shareNet) - 1) < 1e-9, "fn net shares sum to 1");
ok(Math.abs(sum(outFns, (f) => f.shareGross) - 1) < 1e-9, "fn gross shares sum to 1");
ok(Math.abs(sum(outLines, (l) => l.costMio) - 490.69040988) < 1e-4, "costs 490.69");
ok(outLines.length === 72 && outFns.length === 10, "72 lines, 10 functions");
console.log(`wrote ${path.join(outDir, "tax.js")}  lines=${outLines.length} pool=${round(pool, 3)} offsets=${round(offsets, 3)} fabbisogno=${round(fabbisogno, 6)} avanzo=${round(GETTITO - fabbisogno, 3)} mandated(net)=${(mandatedShare * 100).toFixed(1)}%`);
