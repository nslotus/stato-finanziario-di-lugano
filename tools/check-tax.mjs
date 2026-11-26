// Dependency-free invariants check for data/tax.js (or tax.json). Node >= 18.
//   node tools/check-tax.mjs data/tax.js
import fs from "node:fs"; import vm from "node:vm";
const f = process.argv[2] ?? "data/tax.js";
const src = fs.readFileSync(f, "utf8");
const TAX = f.endsWith(".json") ? JSON.parse(src) : (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(src, c); return c.window.TAX; })();
const sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
const bad = [];
const t = (c, m) => { if (!c) bad.push(m); };
t(Math.abs(sum(TAX.lines, "shareNet") - 1) < 1e-9, "lines shareNet sum != 1");
t(Math.abs(sum(TAX.lines, "shareGross") - 1) < 1e-9, "lines shareGross sum != 1");
t(Math.abs(sum(TAX.functions, "shareNet") - 1) < 1e-9, "functions shareNet sum != 1");
t(Math.abs(sum(TAX.functions, "shareGross") - 1) < 1e-9, "functions shareGross sum != 1");
for (const l of TAX.lines) {
  t(Math.abs(l.costMio - l.revenueMio - l.netMio) < 2e-6, `line ${l.code}: net != cost - revenue`);
  t(l.netMio > 0 ? l.shareNet > 0 : l.shareNet === 0, `line ${l.code}: shareNet inconsistent with sign of net`);
  t(l.hash === `settore/${l.code}`, `line ${l.code}: hash`);
}
t(Math.abs(sum(TAX.lines, "netMio") - TAX.taxBase.fabbisognoMio) < 1e-4, "sum of net != fabbisogno");
t(Math.abs(TAX.taxBase.gettitoMio - TAX.taxBase.fabbisognoMio - TAX.taxBase.avanzoMio) < 1e-6, "gettito - fabbisogno != avanzo");
t(Math.abs(sum(TAX.lines.filter((l) => l.netMio > 0), "netMio") - TAX.allocation.bases.net.poolMio) < 1e-4, "pool != sum of positive nets");
for (const fn of TAX.functions) t(Math.abs(sum(TAX.lines.filter((l) => l.fn === fn.code), "shareNet") - fn.shareNet) < 1e-8, `function ${fn.code} shareNet`);
if (bad.length) { console.error("FAIL\n- " + bad.join("\n- ")); process.exit(1); }
console.log(`OK ${TAX.lines.length} lines, ${TAX.functions.length} functions, dataVersion ${TAX.dataVersion}`);
