# BUILD.md: build "Le mie imposte / My taxes" with Claude in Cursor

Audience: you, on Windows, with Cursor (Terminal + Agents window) and Claude. Everything here is a sequence of **small, testable prompts**. Run them in order, one agent chat per step, review the diff, run the check, commit, next.
Nothing in this pack has been applied to the repo. You push.

## 0. Read first: the decisions already made (change them knowingly)

| Decision | Choice | Why |
|---|---|---|
| Default input | The **municipal tax amount from the bill** ("imposta comunale"), in CHF | Simplest and most accurate. The City's calculation notice must show cantonal base tax, multiplier and municipal tax (Art. 295 LT, DFE circular 2021). No tariff modelling needed |
| Income → tax estimate | **Not in v1.** Optional v1.1 (step 13), labelled experimental | Taxable income, deductions, the tax brake, personal tax and tariff edge cases make it easy to be wrong by hundreds of francs, and the top-category rule is unverified. The cantonal calculator is the right tool; link to it |
| Multiplier | **2025: 77% individuals (PF), 82% companies (PG).** 2026: 80% / 85% | Preventivo 2025 p. 47 and resolution p. 205; consuntivo 2025 pp. 13, 57; cantonal DC table; City press release 23.10.2025. Municipal tax = cantonal base tax × multiplier |
| Allocation | **Net cost** per line: (cost − own revenue) / Σ positive net costs; **gross** as a toggle | Matches the City's own "fabbisogno" (accounts p. 40: 234'265'083.08). Gross (what *Il tuo franco* uses) overstates self-funded lines like Trasporti. Full reasoning in SCHEMA.md §2 |
| Where | A **fifth tab "Imposte"** in the tiles/phone UI, route `#imposte`. Fallback if 5 tabs do not fit at 320 px: make it a mode inside the *Il tuo franco* tab | `Il tuo franco` exists only in the tiles/phone UI, not in the sky |
| Data | New generated file `data/tax.js` (`window.TAX`), loaded lazily; pure logic in `assets/tax-calc.js`; UI in `assets/phone.js` | Same patterns as `data-more.js` and `drawFranco()` |
| Privacy | In-browser only; amount never in the URL by default, never stored | Stated in the UI next to the input |

## 0b. Setup (Windows)

```powershell
cd path\to\stato-finanziario-di-lugano
git switch -c feat/le-mie-imposte
node --version                      # needs 18 or newer (the reference tests were run on Node 24)
mkdir tools, tests, docs\tax -ErrorAction SilentlyContinue
# copy from this pack into the repo (keep reference\ and example\ OUTSIDE the repo or under docs\tax):
copy ..\tax-calculator\tools\*.mjs tools\
copy ..\tax-calculator\schema.json docs\tax\
copy ..\tax-calculator\SCHEMA.md docs\tax\
copy ..\tax-calculator\COPY.md docs\tax\
copy ..\tax-calculator\fixtures\vectors.json tests\tax-vectors.json
copy ..\tax-calculator\CLAUDE-context.md CLAUDE.md
# serve the site locally (any static server; no build step):
python -m http.server 8080          # or: npx --yes serve . -l 8080
# then open http://localhost:8080/ and hard-reload (Ctrl+F5) after each change
```

* Git on Windows: if `git diff` shows whole-file changes, set `git config core.autocrlf true` (or keep LF with `.gitattributes`), so Claude's edits stay small.
* Run tests with an explicit file: `node --test tests\tax-calc.test.mjs` (pointing `node --test` at a directory fails on some Node versions).
* In Cursor: open the Agents window, paste the context (step 1) once, then one prompt per chat. Ask Claude to **show the plan before editing** for steps 6–9 (they touch `phone.js`).
* After every step: run the step's check, look at `git diff --stat`, commit with the suggested message.

## 1. Paste first: the context (also saved as `CLAUDE.md` at the repo root)

Paste the full content of **`CLAUDE-context.md`** (in this pack; it is the file you copied to `CLAUDE.md`) as your first message in every new agent chat, or rely on `CLAUDE.md` / a Cursor rule that includes it. It states the repo's conventions (no bundler; `app.js` globals; `phone.js` block scope; `T[lang]` strings; hash routes; `esc()`/`n()`), the hard constraints (strict CSP with `form-action 'none'`, no network, no persistence) and the feature. If you only paste part, paste "Hard constraints".

---

## Step 2. Add the data file (generated)

```text
Task: add the generated data file data/tax.js (window.TAX) for the "Le mie imposte" calculator.

I copied tools/build-tax.mjs and tools/check-tax.mjs from a verified pack. Do this:
1. Read tools/build-tax.mjs and tools/check-tax.mjs. Do NOT change the numbers or the allocation formula. Only adapt paths if needed.
2. Add npm scripts to package.json: "tax": "node tools/build-tax.mjs . data && node tools/check-tax.mjs data/tax.js". Do not add dependencies.
3. Run `npm run tax`. It must print "wrote ... lines=72 pool=384.635 offsets=-150.37 fabbisogno=234.265083 avanzo=23.735 mandated(net)=35.3%" and then "OK 72 lines, 10 functions".
4. Do not edit data/data.js. Do not load tax.js from index.html yet.
5. Show me the first 40 lines of data/tax.js (it is one long line after the header comment, so show the header and the keys of window.TAX).
Stop after that.
```

Check: both commands pass; `git status` shows `data/tax.js`, `data/tax.json` (you may `.gitignore` the json), `tools/*`, `package.json`.
Commit: `data: generated tax.js with 2025 shares by function and line`

## Step 3. The pure compute function + tests (no DOM)

```text
Task: write assets/tax-calc.js and tests/tax-calc.test.mjs. Pure functions, no DOM, no globals except one export.

assets/tax-calc.js must work in the browser (set window.TaxCalc) AND in Node (module.exports), using this wrapper so CSP and node:test both work:
  (function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.TaxCalc = factory(); })(typeof self !== "undefined" ? self : this, function () { "use strict"; ...; return { parseAmount, allocate, roundParts, MAX }; });

1. parseAmount(raw) -> { value } or { error } where error is one of "empty" | "invalid" | "negative" | "toolarge".
   Accept: "4200", "4200.5", "4200.50", "1'234.50", "1’234.50" (U+2019), "1 234,50", "1.234,50", "1,234.50", "CHF 4'200", "Fr. 4200", "1.234.567", "1.234" (read as 1234, thousands), "12,5" (12.5), "0", "0.00", leading/trailing spaces, non-breaking spaces.
   Reject: "", "abc", "12a", "1e9", "0x10", "-5" and "−5" (negative), anything above 1'000'000'000 (toolarge), more than 2 decimals, malformed groupings like "1.2.3,4,5".
   Apostrophes and spaces are always thousands separators. If both "." and "," appear, the last one is the decimal separator. A lone "." or "," followed by exactly 3 digits (and 1-3 digits before) is a thousands separator; followed by 1-2 digits it is decimal.
2. roundParts(exactValues, total, unit): largest-remainder rounding so the rounded parts add up exactly to the rounded total.
3. allocate(amount, TAX, { basis: "net"|"gross", level: "functions"|"lines" }):
   - throws RangeError if amount is not a finite number >= 0.
   - uses TAX.<level>[i].shareNet or shareGross; skips entries whose share is 0 (lines with a negative net cost get no row on the net basis).
   - unit = 1 franc if amount >= 100, otherwise 0.01; the rows' chf values are rounded with roundParts so they sum EXACTLY to the rounded amount.
   - returns { amount, basis, level, unit, rows: [{code, share, exact, chf, mandated}], mandatedChf, total }, rows sorted by share desc then code.
   - mandatedChf (lines level only) = sum of chf of rows whose line has a `mandate`.
4. Tests in tests/tax-calc.test.mjs using node:test and node:assert/strict ONLY (no dependencies). Load TAX from data/tax.json. Use tests/tax-vectors.json for parse cases and the CHF 4000 expected values (net basis, lines level). Also test: amounts [0, 0.05, 1, 99.99, 100, 123.45, 1234.5, 4200, 99999, 1e6, 123456789] all sum exactly, for both levels and both bases; allocate(0) gives zero money everywhere and no NaN; negative/NaN/Infinity throw; lines 910, 969, 961, 963 get no row on the net basis; shares in TAX sum to 1 (1e-9).
Run `node --test tests\tax-calc.test.mjs` and show me the output. Do not touch index.html, app.js, phone.js.
```

Check: all tests green. (A working reference exists in this pack: `reference/tax-calc.js` + `reference/tax-calc.test.mjs`. Do **not** hand it to Claude up front; if Claude's tests fail, diff its behaviour against the reference to find which of the two is wrong.)
Commit: `feat(tax): pure parseAmount/allocate with node tests`

## Step 4. Load the files without breaking the CSP

```text
Task: load the new files. Constraints: CSP script-src 'self' only, no inline JS.

1. index.html: add <script src="assets/tax-calc.js"></script> after data/data.js and before assets/app.js (it is tiny and pure).
2. assets/app.js: add a lazy loader for data/tax.js modelled EXACTLY on how data/data-more.js is loaded (createElement("script"), onload, onerror, a pending queue like whenMore). Name it whenTax(fn). On error, show a role="alert" message like the existing T[lang].moreFail but with a new string moreFailTax (IT and EN). Do not load tax.js on the first screen; only when the tax screen is first opened (call it from the tab route in step 6; for now just define it and export nothing).
3. Do not change anything else. Open the site in the browser: the DevTools Console must show no CSP violations and the Network tab must NOT request data/tax.js yet.
Show me the diff.
```

Check: page loads; no console errors; `TaxCalc` exists in the console (`TaxCalc.parseAmount("1'234.50")` → `{value: 1234.5}`).
Commit: `chore(tax): load tax-calc.js; lazy loader for tax.js`

## Step 5. Strings (IT/EN)

```text
Task: add the UI strings. Source of truth: docs/tax/COPY.md (it contains T.it.tax and T.en.tax as ready-to-paste JS).
1. In assets/app.js add `tax: {...}` inside T.it and T.en (next to `ph`), pasted from COPY.md exactly. Keep both languages identical in shape (same keys). Fix only syntax if a quote clashes.
2. Add tabs.imposte to T.it.ph.tabs ("Imposte") and T.en.ph.tabs ("Taxes") if not present, because writeTabs() reads names from P().tabs.
3. Write a throwaway check (not committed) in the Console or a node script that walks T.it.tax and T.en.tax and prints any key present in one language and missing in the other.
Do not add UI yet. Show me the diff and the result of the key check.
```

Check: key check prints nothing.
Commit: `i18n(tax): IT/EN strings for Le mie imposte`

## Step 6. The route and the tab (plan first)

```text
Task: add the tab "Imposte" and the route #imposte to the tiles/phone UI. FIRST show me a short plan listing every place in assets/phone.js and assets/app.js you will touch; wait for my "go" before editing.

Places I expect (verify each in the code):
- phone.js: the ICON object (add `imposte` with a small stroke icon in the same style: viewBox 0 0 24 24, stroke currentColor), writeTabs() (reads Object.keys(ICON); names come from P().tabs), render() where `const tab = k === "franco" || ... ? k : "settori"` (add "imposte"), the `behind === "franco" ? franco() : ...` chain (add imposte() later in step 7; for now return a placeholder <section class="ph-screen"> with the title), depth() (non-sky routes already return 1), title() (document.title for "imposte" = T[lang].tax.title + " · " + T[lang].h1), sync(), wire(screen).
- phone.js: `#imposte` may carry ONE optional second segment (`#imposte/4200`) used only by the opt-in share link in step 10; parse() already splits on "/".
- app.js: in applyRoute() (sky layout) a hash starting with "imposte" or "franco" must switch to the tiles layout by calling phoneUI.setTiles(true), because the sky has no such screens. Verify what happens today with #franco in the sky layout and keep the same behaviour style.
- style.css: `.ph-tabs { grid-template-columns: repeat(4, 1fr) }` must become repeat(5, 1fr); check the wide layout (`body.wide .ph-tabs`) and the 320 px width: labels must not clip or wrap badly. If "Il tuo franco" does not fit at 320 px, tell me; do not shrink fonts below 11px.
Constraints: no new globals; do not change existing routes; Back/Forward must keep working (go()/route() already handle depth).
After my "go": implement, then show me a screenshot description or the exact manual steps to verify.
```

Check: tab appears; `#imposte` opens the placeholder on phone width, wide tiles and (after switching to the sky) a fresh load of `/#imposte` ends up in the tiles layout; Back works; the 5 tabs fit at 320 px.
Commit: `feat(tax): imposte tab and route`

## Step 7. The screen: input, result, toggles

```text
Task: build the "Le mie imposte" screen in assets/phone.js, modelled on franco()/drawFranco(): a function imposte() that returns the section's HTML, and drawImposte() that fills the live parts. Use TaxCalc (assets/tax-calc.js) and window.TAX (via whenTax from step 4) and the strings in T[lang].tax. No hard-coded numbers.

Layout, top to bottom:
1. eyebrow, h1 (T.tax.title), lede, and directly under the input the privacy sentence (T.tax.privacy) as normal visible text (not a tooltip).
2. A visible disclaimer line (T.tax.disclaimer) ABOVE the result.
3. Input: <label for="tx-amt">, a text input (type="text" inputmode="decimal" autocomplete="off" spellcheck="false", NOT type="number" because it cannot hold 1'234.50), a "CHF" prefix like .ph-amt, help text linked with aria-describedby, preset buttons (T.tax.presets, aria-pressed), a Clear button beside the field (under it on a phone), shown only while the field holds something. No <form> element (CSP form-action 'none'): handle Enter with keydown.
4. Echo line "Letto come CHF 4'200.00" (T.tax.echo) under the input as soon as the text parses; errors from T.tax.errors with role="alert", aria-invalid on the input.
5. Result: lede2 sentence (top two rows), then the rows. Two small segmented controls using the existing .seg pattern: level (functions | lines) and basis (net | gross), default level = functions, basis = TAX.allocation.default ("net"), each with its one-line help (T.tax.basisHelp). Rows: name, share (1 decimal; "<0.1%" below 0.05%), CHF (n(chf, unit<1 ? 2 : 0)), a thin bar (aria-hidden, like .fr-sq), the "cantonale / consortile" tag from the existing cantTag(s) styling for lines whose TAX.lines[].mandate is set, and a "Vedi la voce" link to #settore/<code> (TAX.lines[].hash) at the lines level, #settore/<f> at the functions level.
6. Under the result, shown once: T.tax.mandated(chf, pct) when mandatedChf > 0 (lines level; at functions level compute it from functions[].shareNetMandated), T.tax.mandatedNone, T.tax.offsets.
7. A <details> "Come è calcolato" with howText (fill: multiplier, the first row worked out as an example, the pool), limits list, multiplierNote, sources (reuse srcList/srcHtml styling; list TAX.sources with their URLs and pages), and the data version footer.
8. Language switch must re-render with the same state (amount, level, basis kept in memory variables inside the block, like `amount` for franco).
State lives only in JS variables in the phone.js block. Do not write to localStorage/cookies/URL.
Edge cases: empty -> show no result and the "empty" hint; 0 -> T.tax.errors.zero; > 10'000'000 -> allow but show errors.big.
Run the site, try 4200, 4'200, 1.234, 0, abc, -5, then show me the diff. Do not touch share-link, line sheet, a11y polish yet.
```

Check: `4200` → functions list sums to CHF 4'200; toggling net/gross changes the numbers (Salute 16.3% net vs 12.8% gross); IT/EN toggle keeps the amount.
Commit: `feat(tax): Le mie imposte screen (input, result, toggles, method)`

## Step 8. Accessibility pass

```text
Task: accessibility pass on the "Le mie imposte" screen only. Fix, do not redesign.
1. Every control has a programmatic name: input via <label for>, presets and toggles via visible text, bars aria-hidden. The two segmented controls are role="group" with aria-labelledby and buttons with aria-pressed (existing pattern).
2. Results: render the rows as a real <table> with <caption class="sr-only"> and <th scope="col"> (or an <ol> with visible text), so a screen reader reads name, share and CHF in order. No information only in the bars or in colour; the mandated tag carries text.
3. One polite live region (visually hidden) that announces T.tax.live(...) AFTER typing pauses (debounce ~600 ms), not on every keystroke. Errors use role="alert" on the error element only. Never move focus on input.
4. Keyboard: Tab order is input -> clear (when shown) -> presets -> level -> basis -> rows' links -> details. Enter in the input does nothing destructive (no submit). Escape does not clear. Visible :focus-visible outline on everything (check contrast against the dark background >= 3:1).
5. Touch targets >= 44x44 px; input font >= 16px (no iOS zoom); layout works at 320 px width and at 200% zoom with no horizontal scroll.
6. @media (prefers-reduced-motion: reduce): no animated bars.
7. Add .sr-only to style.css only if it does not exist (check first).
Report what you changed and anything you could not fix. Then I will test with NVDA.
```

Check: tab through with the keyboard only; NVDA (free, Windows) reads label, help, error, result summary once.
Commit: `a11y(tax): labels, table semantics, live region, focus, targets`

## Step 9. The line sheet: "of your CHF X, CHF Y goes here"

```text
Task: when the visitor has entered an amount on the Imposte tab, the line sheet (openSheet in phone.js, the card that slides up for #settore/<line>) shows one extra sentence: T.tax.sheetLine(amt, chf, pct) using TaxCalc.allocate at level "lines" with the current basis; if the line has shareNet 0 and basis is net, show T.tax.noShare instead. Show nothing if no amount is set. Keep it out of the sheet's cache key problem: openSheet() returns early when sheetCode matches, so include the amount and basis in the cache key (sheetCode) or reset it when they change.
Do not store the amount anywhere new. IT and EN. Show the diff.
```

Check: set 4200, open a line from the result → sentence appears; change amount, reopen → updates; no amount → no sentence.
Commit: `feat(tax): personal share in the line sheet`

## Step 10. Share link that does not leak the income

```text
Task: add a "Copia il link" button on the Imposte screen (T.tax.share_.copy).
Default: copies location.origin + location.pathname + "#imposte" (NO amount). Show T.tax.share_.plain next to it.
Opt-in: an unchecked checkbox T.tax.share_.withAmount; when checked, show the warning T.tax.share_.warn and copy "#imposte/<amount>" where <amount> is the parsed value with "." decimal (e.g. #imposte/4200.5). When the page opens with #imposte/<amount>, prefill the input via TaxCalc.parseAmount; a bad segment is ignored silently.
Rules: while typing, the address bar and history must NOT change (no replaceState/pushState on input). The amount must never be written to localStorage, cookies, document.title or the console. Use navigator.clipboard.writeText inside the click handler with a fallback (select + document.execCommand("copy")) and announce T.tax.share_.copied in the live region.
Add tests (node) for the tiny pure helper you write to build/parse the hash (put it in tax-calc.js: shareHash(amount|null) and amountFromHash(segment)).
Show the diff and run the tests.
```

Check: type 4200 → URL unchanged; click copy → clipboard has `…/#imposte`; tick the box → `…/#imposte/4200`; paste into a new tab → prefilled; view DevTools → Application: Local Storage empty.
Commit: `feat(tax): share link without the amount by default`

## Step 11. Edge cases and number formats

```text
Task: harden the Imposte screen. Write each case as a test where it is pure (tests/tax-calc.test.mjs) or as an explicit manual QA line in docs/tax/QA.md where it is UI.
Cases: "" ; "   " ; "0" ; "0.00" ; "0.05" (cents unit, rows sum to 0.05) ; "99.99" ; "100" (franc unit) ; "1'234.50" ; "1’234.50" ; "1 234,50" ; "1.234,50" ; "1,234.50" ; "1.234" (read as 1234; the echo must show it) ; "CHF 4200" ; "4200 CHF" ; "−5" (U+2212) ; "-5" ; "abc" ; "1e9" ; "NaN" ; "Infinity" ; "999'999'999" ; "1'000'000'000" (accepted, max) ; "1'000'000'001" (toolarge) ; "4200.555" (invalid: more than 2 decimals) ; very fast typing then language switch ; paste with newline/tabs.
Confirm: no NaN or "undefined" can ever be rendered; the live region never announces an error as a result; rows always sum to the amount shown; percentages under 0.05% display as "<0.1%".
Fix what fails. Show failing cases first, then the diff.
```

Commit: `fix(tax): number formats and edge cases`

## Step 12. Cross-links, docs, and the CSP/network audit

```text
Task: final integration.
1. On the "Il tuo franco" screen add one sentence under the note linking to #imposte: IT "Per una ripartizione della vostra imposta comunale, vedete «Le mie imposte»." EN "To split your own municipal tax, see “My taxes”." (add strings to T.it.ph / T.en.ph). Add on the Imposte screen a one-sentence note linking back that explains "Il tuo franco" uses gross spending by function and is a different, simpler view.
2. Add a section "Le mie imposte" to METODO.md (Italian) and METHOD.md (English): the formula, the multiplier with sources and pages, the identity Σ net = fabbisogno 234'265'083.08, what is not modelled. Copy the wording from docs/tax/SCHEMA.md §2 and §5.
3. Audit: grep the new code for fetch(, XMLHttpRequest, sendBeacon, localStorage, sessionStorage, document.cookie, eval(, new Function, innerHTML values that skip esc(), and onclick=. Report each hit. The only allowed storage is none.
4. Run: npm run tax && node --test tests\tax-calc.test.mjs. Then list every file changed.
```

Commit: `docs(tax): method, cross-links, privacy audit`

## Step 13 (optional, v1.1). Estimate from taxable income and wealth

Do this only after v1 is live. It adds a second mode, "Stimatemela (sperimentale)". **Do not label it verified until you have compared it with the cantonal calculator** (https://www4.ti.ch/dfe/dc/sportello/calcolatori-dimposta/, "Reddito e sostanza", year 2025).

```text
Task: add the experimental estimator. Data is already in window.TAX.estimator (generated by tools/build-tax.mjs from the 2025 tariffs; see docs/tax/SCHEMA.md §5). Do not change the scales.
1. tax-calc.js: add estimate({ taxableIncome, taxableWealth, category: "A"|"B" }, TAX) -> { category, income, wealth, incomeTax, wealthTax, cantonalBase, multiplier, municipal }.
   Rules: income rounded DOWN to 100, wealth DOWN to 1000; income below TAX.estimator.exemptIncome[category] and wealth below exemptWealth give 0; tax = taxAtUpTo of the previous row + (amount - previous upTo) * rate / 100 (income) or / 1000 (wealth); the FIRST row: amount * rate / 100 (or / 1000). municipal = cantonalBase * TAX.multiplier.pf / 100. Round outputs to cents.
2. Tests: for every row of scales A, B and wealthPerMille, estimate at upTo must equal the official taxAtUpTo within 0.15 + upTo * 0.00003 (the printed rates are rounded to 3 decimals); below-exempt cases are 0; 50049 income rounds to 50000; municipal = base * 77 / 100.
3. UI: a mode switch (T.tax.modes), the fields in T.tax.est, the warning T.tax.est.warn visible ABOVE the fields, the result sentence T.tax.est.result, a button T.tax.est.useIt that copies the municipal figure into the main amount input, and the link to the official calculator (T.tax.est.officialUrl, target=_blank rel=noopener). Same privacy rules as before. Same accessibility rules.
Show the diff and the test output.
```

Manual verification table: enter these into the official calculator and write its results next to the reference output; if every cantonal base tax is within CHF 5 (or 0.1%), set `estimator.status` to `"verified"` in `tools/build-tax.mjs`, regenerate, and drop the word "sperimentale". If not, keep it experimental or remove the key from `tax.js` (the UI must then hide the mode).

| taxable income | taxable wealth | situation | income tax | wealth tax | cantonal base | municipal @77% | official calculator (you fill) |
|---:|---:|:-:|---:|---:|---:|---:|---|
| 30'000 | 0 | A | 982.61 | 0.00 | 982.61 | 756.61 | |
| 60'000 | 0 | A | 4'063.05 | 0.00 | 4'063.05 | 3'128.55 | |
| 100'000 | 0 | A | 8'803.37 | 0.00 | 8'803.37 | 6'778.59 | |
| 200'000 | 0 | A | 21'798.48 | 0.00 | 21'798.48 | 16'784.83 | |
| 400'000 | 0 | A | 49'701.10 | 0.00 | 49'701.10 | 38'269.85 | |
| 60'000 | 0 | B | 2'156.76 | 0.00 | 2'156.76 | 1'660.70 | |
| 150'000 | 0 | B | 12'767.24 | 0.00 | 12'767.24 | 9'830.77 | |
| 300'000 | 0 | B | 33'522.89 | 0.00 | 33'522.89 | 25'812.63 | |
| 800'000 | 0 | B | 106'699.50 | 0.00 | 106'699.50 | 82'158.62 | |
| 0 | 150'000 | A | 0.00 | 0.00 | 0.00 | 0.00 | |
| 0 | 250'000 | A | 0.00 | 300.00 | 300.00 | 231.00 | |
| 0 | 1'000'000 | A | 0.00 | 2'310.00 | 2'310.00 | 1'778.70 | |
| 100'000 | 500'000 | A | 8'803.37 | 910.00 | 9'713.37 | 7'479.29 | |

(The "reference output" columns come from `reference/tax-calc.js` in this pack. They are **not** official figures and have not been compared with the cantonal calculator.)

---

## Manual QA checklist (run before you push; copy to `docs/tax/QA.md`)

**Numbers**
- [ ] CHF 4'000, lines, net: 412 → 410, 930 → 329, 990 → 271, 022 → 266, 512 → 263, 111 → 188, 212 → 173; the rows sum to 4'000; "CHF 1'413 (35%)" in the mandated note.
- [ ] Functions level, net, CHF 1'000: Salute 163, Socialità 142, Finanze 150, Scuole 124, Cultura e sport 117, Amministrazione 94, Trasporti 85, Sicurezza 71, Ambiente 44, Economia 10; sum 1'000.
- [ ] Switch to gross: Salute 128, Finanze 156, Trasporti 121; sums to 1'000.
- [ ] `npm run tax` prints `OK 72 lines, 10 functions`; `node --test tests\tax-calc.test.mjs` is green.
- [ ] Every "Vedi la voce" link opens the right card (`#settore/412`, `#settore/4`).

**Privacy / CSP**
- [ ] DevTools Console: no CSP violations, no errors, in IT and EN, on phone width and wide.
- [ ] Network tab: typing triggers **no** requests; `data/tax.js` is requested once, only after opening the Imposte tab.
- [ ] Go offline after load (DevTools → Network → Offline): the calculator still works.
- [ ] The address bar does not change while typing; Application → Local Storage / Cookies stay empty.
- [ ] "Copia il link" copies `…/#imposte`; with the box ticked `…/#imposte/<amount>` and the warning is visible.

**Behaviour**
- [ ] `/#imposte` opens the screen from a cold load on phone width, wide tiles, and after choosing the sky; Back/Forward behave.
- [ ] Language switch keeps amount, level and basis; every string exists in both languages.
- [ ] Reload: the amount is gone (nothing persisted), the screen is empty and sane.
- [ ] The disclaimer is visible above the result; the multiplier sentence names the year (2025, 77%/82%; 2026: 80%/85%).
- [ ] "Il tuo franco" and "Le mie imposte" link to each other and explain why their numbers differ (gross by function vs net by line).

**Accessibility**
- [ ] Keyboard only: reach every control, no trap, visible focus; Enter does not submit anything.
- [ ] NVDA (Windows) or VoiceOver: label, help and error are read; the result is announced once after a pause; the table is read row by row.
- [ ] 200% zoom and 320 px width: no horizontal scroll, nothing clipped, five tabs fit.
- [ ] `prefers-reduced-motion`: no animation.

**Edge cases** (from step 11): empty, 0, 0.05, 99.99, 100, `1'234.50`, `1’234.50`, `1 234,50`, `1.234,50`, `1.234`, `-5`, `abc`, `1e9`, `999'999'999`, `1'000'000'001`, `4200.555`.

## When the 2026 accounts arrive (spring 2027)

Load them into `data/data.js` as usual, update the constants and sources at the top of `tools/build-tax.mjs` (gettito, fabbisogno, multiplier, pages), run `npm run tax` (it throws if Σ net ≠ the fabbisogno you typed), bump `dataVersion`, update COPY strings that say 2025/2026, re-run the QA. The 2026 multiplier is 80% (PF) / 85% (PG), so `multiplier.year` becomes 2026 and the "next" block is 2027's if the Council has set it.
