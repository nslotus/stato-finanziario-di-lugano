// Pure calculator for "Le mie imposte". No DOM. Browser: window.TaxCalc. Node: module.exports.
// Tested by tests/tax-calc.test.mjs (npm test).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TaxCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Reads "1'234.50", "1’234.50" (the City's typographic apostrophe), "1 234,50", "1.234,50", "1,234.50", "CHF 4200", "4200.5".
  // Returns { value } or { error } where error is "empty" | "invalid" | "negative" | "toolarge".
  const MAX = 1e9;
  function parseAmount(raw) {
    if (raw == null) return { error: "empty" };
    let s = String(raw).replace(/CHF|Fr\.?|\u00a0|\u202f/gi, " ").trim();
    if (s === "") return { error: "empty" };
    if (/^[-−–]/.test(s)) return { error: "negative" };
    s = s.replace(/['’`´ ]/g, "");                       // apostrophes and spaces are always thousands separators
    if (!/^[0-9.,]+$/.test(s)) return { error: "invalid" };
    const dots = (s.match(/\./g) || []).length, commas = (s.match(/,/g) || []).length;
    let intPart, frac = "";
    if (dots && commas) {                                // the last separator is the decimal one
      const d = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
      if (s.indexOf(s[d]) !== d) return { error: "invalid" };   // the decimal separator may appear once
      intPart = s.slice(0, d).replace(/[.,]/g, ""); frac = s.slice(d + 1);
    } else if (dots + commas === 0) {
      intPart = s;
    } else {
      const sep = dots ? "." : ",", n = dots || commas, d = s.lastIndexOf(sep), after = s.length - d - 1;
      if (n > 1) {                                       // 1.234.567 -> thousands
        if (!/^\d{1,3}(?:[.,]\d{3})+$/.test(s)) return { error: "invalid" };
        intPart = s.replace(/[.,]/g, "");
      } else if (after === 3 && d > 0 && d <= 3) {       // 1.234 / 1,234 : read as thousands (the echo shows it)
        intPart = s.replace(sep, "");
      } else if (after >= 1 && after <= 2) { intPart = s.slice(0, d) || "0"; frac = s.slice(d + 1); }
      else return { error: "invalid" };
    }
    if (!/^\d+$/.test(intPart) || (frac && !/^\d{1,2}$/.test(frac))) return { error: "invalid" };
    const value = Number(intPart + (frac ? "." + frac : ""));
    if (!Number.isFinite(value)) return { error: "invalid" };
    if (value > MAX) return { error: "toolarge" };
    return { value };
  }

  // Largest-remainder rounding: the rounded parts add up to the rounded total exactly.
  function roundParts(exact, total, unit) {
    const U = Math.round(total / unit), q = exact.map((v) => v / unit);
    const fl = q.map(Math.floor); let left = U - fl.reduce((s, v) => s + v, 0);
    const order = q.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let k = 0; k < left; k++) fl[order[k % order.length][1]] += 1;
    return fl.map((v) => Math.round(v * unit * 100) / 100);
  }

  // allocate(amountChf, TAX, { basis: "net" | "gross", level: "functions" | "lines" })
  function allocate(amount, TAX, opts) {
    opts = opts || {};
    const basis = opts.basis || TAX.allocation.default, level = opts.level || "functions";
    if (!(amount >= 0) || !Number.isFinite(amount)) throw new RangeError("amount must be a finite number >= 0");
    const key = basis === "gross" ? "shareGross" : "shareNet";
    const list = (level === "lines" ? TAX.lines : TAX.functions).filter((x) => x[key] > 0);
    const unit = amount >= 100 ? 1 : 0.01;
    const exact = list.map((x) => amount * x[key]);
    const rounded = roundParts(exact, amount, unit);
    const rows = list.map((x, i) => ({ code: x.code, share: x[key], exact: exact[i], chf: rounded[i], mandated: level === "lines" ? !!x.mandate : undefined }))
      .sort((a, b) => b.share - a.share || (a.code < b.code ? -1 : 1));
    const mandatedChf = level === "lines" ? rows.filter((r) => r.mandated).reduce((s, r) => s + r.chf, 0) : null;
    return { amount, basis, level, unit, rows, mandatedChf, total: Math.round(rows.reduce((s, r) => s + r.chf, 0) * 100) / 100 };
  }

  // Share link, made only when the visitor asks: "#imposte/<whole francs>", plus "/lordo" on the gross basis.
  // Amounts that round outside 1..SHARE_MAX get no link (null); a segment is read back only if it is such an integer.
  const SHARE_MAX = 1e7;
  function shareFragment(amount, basis) {
    const v = Math.round(amount);
    if (!Number.isFinite(v) || v < 1 || v > SHARE_MAX) return null;
    return "#imposte/" + v + (basis === "gross" ? "/lordo" : "");
  }
  function amountFromFragment(segment) {
    if (typeof segment !== "string" || !/^[1-9][0-9]{0,7}$/.test(segment)) return null;
    const v = Number(segment); return v <= SHARE_MAX ? v : null;
  }

  return { parseAmount, allocate, roundParts, shareFragment, amountFromFragment, MAX };
});
