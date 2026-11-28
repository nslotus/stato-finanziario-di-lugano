// Run: node --test tests/tax-calc.test.mjs   (Node >= 18, no dependencies)
// TAX comes from docs/data/tax.js (window.TAX). The sibling tax.json is generated and not committed.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import vm from "node:vm"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { parseAmount, allocate, estimate, shareHash, amountFromHash } = require("../docs/assets/tax-calc.js");
const TAX = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(new URL("../docs/data/tax.js", import.meta.url), "utf8"), c); return c.window.TAX; })();
const V = JSON.parse(fs.readFileSync(new URL("./tax-vectors.json", import.meta.url), "utf8"));

test("parseAmount: accepted formats", () => { for (const [raw, want] of V.parse.ok) assert.equal(parseAmount(raw).value, want, raw); });
test("parseAmount: rejected input", () => { for (const [raw, err] of V.parse.bad) assert.equal(parseAmount(raw).error, err, String(raw)); });

test("allocate: parts add up to the amount, for many amounts and both levels and bases", () => {
  for (const amount of [0, 0.05, 1, 99.99, 100, 123.45, 1234.5, 4200, 99999, 1e6, 123456789]) for (const level of ["functions", "lines"]) for (const basis of ["net", "gross"]) {
    const r = allocate(amount, TAX, { level, basis });
    assert.equal(r.total, Math.round(amount * (amount >= 100 ? 1 : 100)) / (amount >= 100 ? 1 : 100), `${amount} ${level} ${basis}`);
    assert.ok(r.rows.every((x) => x.chf >= 0));
  }
});
test("allocate: zero gives zero rows of money, not NaN", () => { const r = allocate(0, TAX); assert.ok(r.rows.every((x) => x.chf === 0)); assert.equal(r.total, 0); });
test("allocate: rejects negative / NaN / Infinity", () => { for (const a of [-1, NaN, Infinity]) assert.throws(() => allocate(a, TAX)); });
test("allocate: known values on CHF 4000 (net basis, lines)", () => {
  const r = allocate(4000, TAX, { level: "lines", basis: "net" });
  for (const [code, chf] of V.allocate4000Net) assert.equal(r.rows.find((x) => x.code === code).chf, chf, code);
});
test("allocate: lines with negative net cost get nothing on the net basis", () => {
  const r = allocate(1000, TAX, { level: "lines" });
  for (const code of ["910", "969", "961", "963"]) assert.equal(r.rows.find((x) => x.code === code), undefined);
});
test("data: shares sum to 1", () => { for (const k of ["shareNet", "shareGross"]) for (const L of ["lines", "functions"]) assert.ok(Math.abs(TAX[L].reduce((s, x) => s + x[k], 0) - 1) < 1e-9); });

test("estimate: reproduces the official 'imposta dovuta' at every category bound (scales A, B, wealth)", () => {
  for (const cat of ["A", "B"]) for (const row of TAX.estimator.scales[cat]) {
    if (row.upTo == null) continue;
    const got = estimate({ taxableIncome: row.upTo, category: cat }, TAX).incomeTax;
    assert.ok(Math.abs(got - row.taxAtUpTo) < 0.15 + row.upTo * 0.00003, `${cat} ${row.upTo}: ${got} vs ${row.taxAtUpTo}`);
  }
  for (const row of TAX.estimator.scales.wealthPerMille) { if (row.upTo == null) continue; assert.ok(Math.abs(estimate({ taxableWealth: row.upTo }, TAX).wealthTax - row.taxAtUpTo) < 0.15); }
});
test("estimate: below the exempt minimum is zero; rounding down to 100/1000", () => {
  assert.equal(estimate({ taxableIncome: 12499 }, TAX).incomeTax, 0);
  assert.equal(estimate({ taxableIncome: 20300, category: "B" }, TAX).incomeTax, 0);
  assert.equal(estimate({ taxableWealth: 199999 }, TAX).wealthTax, 0);
  assert.equal(estimate({ taxableIncome: 50049 }, TAX).income, 50000);
});
test("estimate: municipal = cantonal base x 77%", () => { const r = estimate({ taxableIncome: 91400 }, TAX); assert.equal(r.municipal, Math.round(r.cantonalBase * 77) / 100); });

test("share link: whole francs 1..10'000'000, /lordo on gross; anything else gives no link or is ignored", () => {
  assert.equal(shareHash(4200, "net"), "#imposte/4200");
  assert.equal(shareHash(4200.5, "net"), "#imposte/4201");
  assert.equal(shareHash(4200.49, "gross"), "#imposte/4200/lordo");
  assert.equal(shareHash(1, "net"), "#imposte/1");
  assert.equal(shareHash(10000000, "gross"), "#imposte/10000000/lordo");
  for (const none of [0, 0.05, 0.49, 10000000.5, 1e9, -5, NaN, Infinity, null]) assert.equal(shareHash(none, "net"), null, String(none));
  assert.equal(amountFromHash("4200"), 4200);
  assert.equal(amountFromHash("1"), 1);
  assert.equal(amountFromHash("10000000"), 10000000);
  for (const bad of ["", "abc", "0", "-5", "1e9", "1e3", "4200.5", "04200", "10000001", "1000000000", "1'000", " 42", undefined]) assert.equal(amountFromHash(bad), null, String(bad));
});

// Step 11: the formats and edge cases a visitor can type or paste (the UI cases are in spec/QA.md)
test("edge cases: every format and limit reads as expected", () => {
  const ok = [["0", 0], ["0.00", 0], ["0.05", 0.05], ["99.99", 99.99], ["100", 100], ["1'234.50", 1234.5], ["1’234.50", 1234.5], ["1 234,50", 1234.5],
    ["1.234,50", 1234.5], ["1,234.50", 1234.5], ["1.234", 1234], ["CHF 4200", 4200], ["4200 CHF", 4200], ["999'999'999", 999999999],
    ["1'000'000'000", 1e9], ["4200\n", 4200], ["\t4'200\t", 4200], ["4 200", 4200], ["4'200\r\n", 4200]];
  for (const [raw, want] of ok) assert.deepEqual(parseAmount(raw), { value: want }, JSON.stringify(raw));
  const bad = [["", "empty"], ["   ", "empty"], ["−5", "negative"], ["-5", "negative"], ["abc", "invalid"], ["1e9", "invalid"], ["NaN", "invalid"],
    ["Infinity", "invalid"], ["1'000'000'001", "toolarge"], ["4200.555", "invalid"]];
  for (const [raw, want] of bad) assert.deepEqual(parseAmount(raw), { error: want }, JSON.stringify(raw));
});
test("edge cases: cents below CHF 100, francs from 100; rows add up to the rounded amount, never NaN", () => {
  for (const [v, unit, total] of [[0.05, 0.01, 0.05], [99.99, 0.01, 99.99], [100, 1, 100], [1234.5, 1, 1235], [1234, 1, 1234], [999999999, 1, 999999999], [1e9, 1, 1e9]])
    for (const level of ["functions", "lines"]) for (const basis of ["net", "gross"]) {
      const a = allocate(v, TAX, { level, basis }), where = `${v} ${level}/${basis}`;
      assert.equal(a.unit, unit, where);
      assert.equal(Math.round(a.rows.reduce((t, r) => t + r.chf, 0) * 100) / 100, total, where);
      assert.ok(a.rows.every((r) => Number.isFinite(r.chf) && Number.isFinite(r.share) && r.chf >= 0), where);
    }
});
test("edge cases: some lines are under 0.05% (shown as <0.1%), none on the functions level", () => {
  assert.ok(allocate(4200, TAX, { level: "lines", basis: "net" }).rows.some((r) => r.share < 0.0005));
  assert.ok(allocate(4200, TAX, { level: "functions", basis: "net" }).rows.every((r) => r.share >= 0.0005));
});
