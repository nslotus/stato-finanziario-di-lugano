# Changelog

## Unreleased

- Dependencies, runtime and housekeeping:
  - `.nvmrc` moved from Node.js `25.9.0` (EOL) to `26.15.0` (Active LTS), synced across `README.md`, `LEGGIMI.md`,
    `METHOD.md` and `METODO.md`.
  - Dev/verification dependencies updated: `@types/node` `26.6.12`, `pdf-parse` `1.1.4`, `tsx` `4.23.16`, `pypdf`
    `7.4.0` (hash-pinned in `requirements-verify.txt`).
  - Docs & git metadata: `CONTRIBUTING.md` notes `tests/csp.test.mjs` under `npm test`; `spec/BUILD.md` cleaned up as a
    historical build log; `.gitattributes` marks generated `docs/data/*.js` bundles `linguist-generated=true`.
  - `npm run verify:online` re-run on 14 December 2026 (recorded in `METHOD.md` / `METODO.md` §6.4): 68 of 76 same
    (all 7 `dati-di-lugano` pins match), `ustat-T_030204_040.xlsx` revised by USTAT (Lugano 2025: 15'698 → 15'699;
    archived snapshot kept unchanged).

- Page hardening and mobile load fix:
  - Sky chrome stays hidden (`body:not(.sky)`) until JavaScript explicitly enables the sky view, preventing a brief flash
    of desktop header/bottom controls on phones and in the default tiles layout.
  - `esc()` also escapes single quotes (`&#39;`), hash decoding is guarded against malformed percent-encoding
    (`decodeHash()`), and `tests/csp.test.mjs` also rejects `eval(`, `new Function`, `document.write(` and `javascript:`
    URIs.
  - Local dev server (`scripts/serve.js`) tightens the root prefix check (`root + path.sep`), returns HTTP 400 on
    malformed request URIs, and sets `X-Content-Type-Options: nosniff`.
  - `METHOD.md`, `METODO.md` and `src/online.ts` wording for the `dati-di-lugano` pins aligned with `SECURITY.md` (the
    manifest SHA-256 pins each file; the commit records its origin).

- Handover clean-up, nothing on the page changes:
  - The CSP drops `style-src 'unsafe-inline'`. Markup strings carry computed styles as `data-css`, set through the
    CSSOM by `inlineCss` after each render. `tests/csp.test.mjs` fails if the policy loosens or an inline style,
    script or event-handler attribute comes back. `SECURITY.md` says what the policy enforces and what GitHub Pages
    cannot (no response headers, so no `frame-ancestors`).
  - `npm test` runs the tax calculator's tests and the CSP tests, in CI too. The stale reference calculator in
    `spec/reference/` is removed; `docs/assets/tax-calc.js` is the one copy.
  - New `CONTRIBUTING.md` (data flow, scripts, common changes); `CLAUDE.md` brought up to date; Dependabot proposes
    updates to the pinned GitHub Actions.
  - Dead code removed: 20 unused declarations in `src/`, three functions, two strings and one CSS rule on the page;
    the six copies of `findPage` are one, in `src/adapters/common.ts`. The rebuild is byte-identical.
  - Integrity wording: `SECURITY.md` and `METHOD.md` §3 say what the SHA-256
    fingerprints prove (a file is the one recorded) and what they do not (who archived it, or when; the manifest is in
    the same repository, commits are unsigned). `PROVENANCE.md` gives the full commit IDs of the `dati-di-lugano`
    pins; `SOURCES.md` and `FONTI.md` label their hash column as a 16-digit prefix; the share-link helpers are
    `shareFragment` and `amountFromFragment`, since they build an address fragment, not a hash.

- The experimental estimator (taxable income and wealth to municipal tax) is deleted: `estimate()` and its tests,
  the 2025 tariff and the `estimator` block of `tax.js`, the two sources only it cited (Bollettino ufficiale 36/2024,
  ESTV Foglio cantonale; they were listed under "Come è calcolato" as if the calculation used them), its Italian
  and English strings, and its parts of `spec/`. No screen ever asked for those amounts; the municipal tax is
  printed on the same notice that the field already takes; and the estimate ignored the tax brake, the personal tax
  and the municipal property tax, so it would have been the one figure on the page not from the accounts, and the
  least accurate. `tax.js` is 2.5 KB smaller. It is in the git history if it is ever wanted again.
- Reviewer's note on fingerprints and source meaning:
  - Check 8 (and check 15 with pypdf) no longer accepts a number just because it is printed somewhere on the cited
    page. Each of the 36 figures read from a PDF has an anchor in `src/anchors.json`, the printed text around the
    value with a word that says what it is, and must be printed there. Before, PM10 2025 read as 2024's 13 passed,
    because 13 is printed in the same row; a new self-test case shows it now fails. Five figures were matched by a
    value printed more than once on the page (2.00% unemployment in both years, 287 requests and 287 accepted
    requests, 1'774 assistance cases in 2017 and 2025, 3'885 offences three times, PM10); each is now tied to its
    row. No figure changed.
  - New `npm run verify:online`: downloads every archived source again and compares it with its fingerprint; it
    fails if a file pinned to a commit of `dati-di-lugano` differs. Not in GitHub Actions. First run, 2 December
    2026: 68 of 76 the same (all 7 pinned files), `ustat-T_030204_040.xlsx` replaced by the Canton, 2 live pages
    changed, 3 servers unreachable (HTTP 503, 500, 403), 2 query files not fetched.
  - `METHOD.md` and `METODO.md` say what checks 1, 3 and 8 prove and what they do not (§6.3, new §6.4); the count of
    PDF figures was given as 25 and is 36.
- Reviewer's note on the waste figure's population: its method gives 404 kg per resident on the 63'629 permanent
  residents, read from the USTAT population table (T_010202_020, sheet 2024), which the figure did not cite. It does
  now. The same gap was in three more figures: culture and sport spending per resident divide each municipality by
  that table, and net debt per resident states the 63'629 the Canton divides by. Check 2 now requires every figure
  divided by residents, or giving Lugano's population in its text, to cite the population's source (22 figures). The
  USTAT table and the Canton's appendix (tab8) give the same population for all 106 municipalities, so no number
  changed. Self-test: 28 planted errors, all caught.
- Reviewer's last notes:
  - The "Netto" explanation appears once per view, not on every card.
  - A star opened in the sky now sits at its own gap in its card; 710 (+4.14) was drawn on the budget line.
  - Function, sector and group cards name the lines that weigh most on the net gap, e.g. Ambiente (+5.72): 710 +4.14,
    720 +2.85, 769 −0.68. Each has its "Perché?".
  - The tax notes (910, centre 2010) quote the City's itemised list (p. 127), including global tax credits of −2.62.
    The items add up to +27.95 against a revenue gap of +27.61; the note says the 0.34 difference is not itemised.
    The full card shows the line's net gap next to it.
- Reviewer's notes on the net gap:
  - Line 910 Imposte showed a net gap of −286.47, because the budget's table by function leaves out the CHF 258.0
    million tax yield (p. 40) that the accounts book on 910. The yield is now added to 910's budget revenue, and
    budget revenue by function equals the approved budget's printed total, 473'506'270, to the franc. 910's net gap
    is now −28.47: tax windfalls, mostly from commodity-trading and shipping companies (pp. 14, 58).
  - Every large net gap now has its "Perché? Ricavi e netto", by the same ±1 million / ±25% rule: 17 lines. Among
    them: 720 wastewater, where CHF 4.45 million of sewer charges were credited back to AIL after a 2023 double
    payment (p. 163); 969, a CHF 10.84 million book revaluation of the former Castagneto care home (p. 53).
  - Every card explains "Netto" in a visible line, not only in a tooltip.
- A "consortile" tag next to "cantonale" marks lines paid to consortia of municipalities in which the City has a
  share of votes and costs: 162 civil protection, 422 Croce Verde, 741 river works (2025 accounts, p. 33 and p. 47).
  The same rule applies: the cited accounts must make up at least 90% of the line. Wastewater (720) is 78%, so it is
  not tagged. The data file is now `src/vincoli.json`.
- Net gap and cantonal lines. Every card now shows the net gap (the cost gap less the revenue gap) next to the cost
  gap. The table and the phone list can sort by it. Aviation (632), +1.52 on cost, is −0.04 net: its revenue rose
  as much. Wastewater (720) is the other way round: −1.67 on cost, +2.85 net, because its revenue fell. The revenue
  is the RICAVI column of the same tables and row 4 of each centre's table. Centre 2010's actual revenue includes
  the tax yield and its budget does not, so the yield is taken out, as in the department table.
- Lines whose amount the Canton sets or calculates carry a small "cantonale" tag: 412, 421, 512, 522, 532 and 930.
  Each tag shows the basis and the documents' own words. A line is tagged only when the cited accounts make up at
  least 90% of it. For 930 the note says that 1.5 of its +2.39 gap was the City's own choice. A legend says that
  untagged lines are not necessarily the Municipio's choice, since the City does not publish spending by legal
  basis. Check 17 now also finds each cantonal quote and account amount on its page.
- Reviewer's notes:
  - The page is now called "Lugano: spesa 2025 rispetto al preventivo" (EN "Lugano: 2025 spending against budget");
    the sky keeps the name *Cielo del preventivo* as the explore mode.
  - In the function view the budget axis reads "preventivo 2025 · proposta del Municipio", since those bars use the
    proposal (497.4) while the headline uses the approved budget (497.5).
  - The full card no longer shows the heading "Perché?" twice. In English, City quotes are labelled "translated from
    Italian".
  - Il quadro's spending chapter sums up the notes: of 12 large gaps by function the City explains 7, comments on 3
    without explaining them and says nothing on 2. The largest it leaves unexplained is 022 Servizi generali, altro
    (−3.19 million).
  - The spending bridge names the City's own headline, "spese effettive totali" of 487.4 million (p. 12): total
    spending without internal charges. The build reads the figure from the page and checks it.
  - Revenue notes give one year per sentence: taxes from 2024 to 2025 (companies 75.6 → 71.3), and the cantonal and
    federal company taxes each with their latest year.
  - The chart of total spending by year adds the 2026 budget (505.7 million, 2027 budget message p. 21). The build
    checks that the same row's 2027 budget and 2025 actual equal the functional tables'.
- "Perché?": every line whose 2025 actual is at least CHF 1 million or 25% away from its budget now carries a note: 24
  lines, 12 by function and 12 by department. Each note gives the City's own words with their page, or says that the
  City gives no reason and names the pages read. The notes are in the line's card, its full view and the phone card,
  and a "?" marks the line in the table. The largest, 710 Approvvigionamento idrico (+1'403.7%), is not water: CHF
  4.16 million of its 4.44 million is an allowance for doubtful tax receivables. The City recorded that allowance for
  the first time in 2025, in the same cost centre as the water used by its buildings (p. 280, to the cent). The note
  says so and marks it as calculated here, since the City does not say why the allowance is classed as water supply.
  Check 17 requires a note for every line over the threshold and finds every quote on its page with both PDF readers;
  the self-test removes a note and changes a word of a quote. The quotes were gathered with an AI assistant and every
  one is checked against its page.
- One year and one measure of spending in Il quadro. Money in, money out and the total now come from the 2025 accounts,
  the year the sky shows: spending CHF 490.7 million (total spending, group 3), revenue CHF 514.4 million, so the
  result is +23.7. Before, the overview opened on the canton's 2024 figures (485.1, revenue 479.8, health 60.8) next to
  the sky's 2025 figures. The opening explains how 490.7 becomes the City's operating spending of 473.6: without
  financial spending (13.8) and internal charges between services (3.3). The 2024 figures remain only where Lugano is
  compared with the other municipalities, and say so. A new adapter reads spending and revenue by type from the 2025
  accounts (pp. 41–56). The build stops unless the groups add up to the printed totals and operating spending matches
  the City's summary. Checks 8 and 15 now also look for these figures on their pages.
- Check 16: every sentence of the overview that gives an amount names its year (bonds and interest now give their
  date). The self-test plants an amount without a year.
- The page opens on the tiles on every screen. The headline reads 490.7 against the approved budget of 497.5 (−6.8);
  a note says that tiles and lines use the Municipio's proposal (497.4), the only budget the City splits by function.
  On a computer the sky is the explore mode ("✦ Esplora il cielo"); the browser remembers it only if the visitor
  chooses it. A first visit is offered a three-step tour (the total, the tiles, the 710 card with its "Perché?"), and
  the sky's tour went from twelve steps to three. Neither tour starts or moves on by itself; the autoplay is gone.
- The documentation in Italian, so the method can be checked without English: `METODO.md` (the full method and the 15
  checks), `LEGGIMI.md` (the README), and `FONTI.md` and `CIFRE.md` (every source and figure, generated by `npm run docs`
  next to `SOURCES.md` and `FIGURES.md`). The pairs must be updated together: check 12 now fails if `METODO.md` or
  `LEGGIMI.md` differ from `METHOD.md` or `README.md` in their sections or in any number, and it runs in `--quick` too;
  the self-test plants a number changed in one language only. The translations were drafted with an AI assistant and
  await review by a native speaker. The page's instructions ("?") and the phone's "Come si legge" link to the method in
  the page's language.
- Computers: a calmer top bar. "Cielo | Riquadri | Tabella" is one switch for how to look at the data; one language
  button shows the other language; "CHF | %" moved to the corner beside the legend, since it changes how the heights
  read. The top bar is now four groups: functions or departments, the view, Il quadro, the language.
- The sky's labels: a label's width now counts its second line too, so labels near the right edge (Finanze) are no
  longer cut; a label also avoids covering other stars, trying right, left, above and below in turn (Economia's figures
  covered a neighbouring star).
- Moody's: the rating note now reads from the City's news page of 26 October 2026 (archived): Aa3 with a stable outlook,
  confirmed for the tenth consecutive year in the periodic review published on 23 October 2026. The build checks that the
  count follows on from the October 2025 release (ninth year). The note's earlier "confirmed in April 2026" had no
  archived source and is removed.
- From volunteer checkers:
  - The source notes (sheet, row, column, page) were in English on the Italian page. They are now shown in Italian, from
    `translations/sources-it.json` (266 notes, 72 publishers); check 9 requires one for every source the page shows.
  - Net investment in the 2026 budget appeared as 262.4, 263.5 and 264. It is now 262.4 everywhere: the figure of the
    financial plan and the 2027 budget message, the one the 2026 overall result agrees with (21.6 − 262.4 = −240.8). The
    2026 press release's 263.5 is named in the overview's note; the chart shows one decimal so it no longer rounds to 264.
    The build's check that self-financing − investment = overall result is tightened from 1.2 to 0.06 million.
- Stronger checks, closing the gaps a review would find:
  - Check 8 now covers all 25 figures read from PDFs: those read across pages or from a whole document are searched
    there, and the planned asset sales (306.1 mio, not printed as one number) must equal the sum of their printed parts.
  - Check 13 now covers the 43 groups, 10 functions and the City's total as well as the 72 lines, so the lines are tied
    to the City's own printed totals (252 values).
  - Check 8 matches whole numbers only ("675" no longer matches inside "1'675"), and reads thousands written with a
    comma: the Plan B figure (CHF 5,000,000, an English document) had passed only by matching "5,00" inside it.
  - Check 4 also sums the department side's budgets (centres → divisions → departments).
  - New check 14: all 111 departments, divisions and cost centres of the 2025 accounts against their printed tables,
    through the arithmetic printed on each row. It reports one inconsistency in the source (centre 4101's printed
    differences); six rows that the arithmetic alone reads two ways are decided by check 4's budget sums.
  - New check 15: checks 8 and 13 again with pypdf, a second PDF reader that shares no code with pdf.js, finding the
    costs column by each row's arithmetic only. pypdf is pinned by hash in `requirements-verify.txt`.
  - Tolerances tightened to what rounding allows: sums CHF 0.05 (were CHF 100–10,000), printed values to the centime.
  - New `npm run verify:selftest`: 19 planted errors, each caught by the expected checks; GitHub Actions runs it.
- Lighter first load: the page's data is split in two. `data/data.js` (37 KB compressed, was 294 KB) holds every number
  the tiles, lists, sky and table are drawn from; `data/data-more.js` holds what only a card or the overview shows and is
  read right after the first screen. Opening a card before it has arrived waits for it; if it cannot be read, the page
  says so. `src/sitedata.ts` splits and joins the two; joined, they are identical to the single file they replace, and
  `npm run docs` and `npm run verify` read them joined.
- Computers: a "Riquadri / Tiles" view beside the sky ("▦ Riquadri" in the sky's toolbar, "✦ Cielo" to go back). The
  tiles sit on the left; on the right, the sectors' own gaps, or once one is chosen, its lines; a line's card opens from
  the right. The same addresses, full cards, overview, table and tour as on phones. The browser remembers the choice.
- Check 13: every one of the 72 lines' budget and actual is compared with the number printed on its row of the cited
  page, in the COSTI column found from its heading (144 values). A value read from the wrong row or column, or off by a
  franc, fails; tested by planting two such errors, which check 4's sums let through in one case.
- The "Data wanted" questions (missing datasets) moved from `dati-di-lugano` to this repository's issues #1–#7, and the
  page links there. `dati-di-lugano` is archived.
- Removed `sources/dati-di-lugano@8c1fd28-city-figures.json`, an older copy that nothing cited (the figures use
  `61e3dbe`). Check 2 now also fails on any file in `sources/` that the manifest does not list.
- Phones: screen readers hear each line's budget, actual and gap in a sector's list. SECURITY.md now names what a phone
  keeps (whether the tour was offered) and that typed amounts and searches are sent nowhere.
- The page is now called "Cielo del preventivo, Lugano" in Italian and "Sky budget, Lugano" in English (was "Il cielo del preventivo" /
  "The budget sky").
- Phones: a five-step guided tour, opened from "?" in the header (first-time visitors are offered it once). Each
  step outlines what it explains; it never plays by itself, and moving elsewhere ends it.
- Phones: the text in each tile is fitted to its space (smaller type, then a shortened name) without splitting words,
  and is dark or light by whichever has more contrast with the tile.
- Phones: a sector whose tile is too small for its label (8 Economia) is listed under the tiles with its spending and gap.
- "Il quadro", money out by sector: 0 General administration and 9 Finance and taxes now open their sector's card
  like the other eight (they have no per-resident figure of their own, so they were plain text).
- Phones get their own layout instead of the sky: the sectors as tiles sized by spending and coloured by their gap, a
  sector as a list of its lines' gaps around the budget, a line's card sliding up from the bottom, "Il tuo franco" and a
  searchable table, with a tab bar for these and "Il quadro". The full cards and the overview are the same as on a
  computer; the overview's charts are drawn at the phone's width. The addresses are shared with the sky (#settore/2,
  #settore/212, #settore/212/scheda, #quadro), and the Back button steps back one screen at a time. "Il tuo franco"
  shows each sector's share and spending, how the split is calculated with a worked example, the source document and
  the data file. Drawn without any
  added library, so the page's security rules are unchanged.
- Phones: a two-column header. Left: the title, "Il quadro" and "Tabella", the view by functions or departments. Right,
  right-justified: IT/EN, "▶ Tour" and "?", CHF/%. Nothing scrolls sideways any more.
- Phones: a star opened with a long name no longer runs into the first card; the name wraps in its own space, the top bar
  keeps a background while scrolling, and "Torna al cielo" stays on one line.
- "▶ Tour" and "?" moved under the title and subtitle, where a first-time visitor starts reading.
- The "Il quadro / Big picture" button is outlined in gold with a slow glow, so the overview is easy to find (no animation
  when the system asks for reduced motion).
- The card of a selected star can be dragged anywhere on the sky (or moved with the arrow keys), so it no longer hides
  the stars and links behind it. It stays where it was put, also for the next star, until ↺ puts it back beside its star.

## 1.0.0 — unreleased

First public version.

- The sky of the City of Lugano's 72 spending lines of 2025, budget against actual, by function and by department.
- 106 figure records with explanation, method, comparison with Ticino's municipalities, breakdown charts and sources.
- The overview: total spending 2023–2027, revenue, spending, result, investment, debt to 2033, bonds, interest,
  comparison in Ticino, staff, missing datasets.
- 74 archived source documents with SHA-256 fingerprints; `npm run verify` with 12 checks, run by GitHub Actions.
- Italian and English.

Last `npm run verify`, 27 October 2026, all 15 checks passed:

```
PASS   1  sources match their fingerprints                                              75 files, 134.0 MB, all match, names exact
PASS   2  every cited file is archived, every archived file is cited                    75 files cited 1075 times
PASS   3  files pinned from dati-di-lugano name the commit of their URL                 7 files, 6 commits of github.com/nslotus/dati-di-lugano
PASS   4  sums add up (recomputed here, not by the build)                               183 sums
PASS   5  budget against actual: actual − budget = printed difference                   18 rows
PASS   6  ranks and medians among Ticino's municipalities                               29 figures, each against 106 municipalities
PASS   7  canton indicator rank = 106 − page rank + 1 (net debt per resident)           canton 96/106 (1 = lowest debt), page 11th highest
PASS   8  values read from PDF pages are printed on the cited page                      25 figures: 20 on their page, 4 within their cited pages or document, 1 as the sum of its printed parts
PASS   9  every name has an English name, every source an Italian one, none unused      189 names in English; 267 source locators and 73 publishers in Italian
PASS  10  no keys, tokens, personal paths or addresses                                  87 files scanned
PASS  11  rebuild is byte-identical                                                     7 files rebuilt from the archived sources, identical
PASS  12  generated docs are current, and the Italian documents match the English ones  SOURCES.md, FIGURES.md, FONTI.md, CIFRE.md generated; METODO.md matches METHOD.md, LEGGIMI.md matches README.md
PASS  13  every line, group and function is printed on its row of the cited page        252 values (126 rows × budget and actual): budget pp. 221–223, actual pp. 238–239, COSTI column
PASS  14  every department, division and cost centre is printed in the 2025 accounts    111 departments, divisions and centres (83 from their own tables, 37 from the overview tables; divisions with both, in both); as printed: 4101: printed differences 74903.76 and 46779.89 do not recompute from 4948306.79 − 4873420 and 4948306.79 − 4901543.87; 6 rows read two ways by their arithmetic alone (1213, 1214, 1230, 1231, 1232, 1401): their divisions' printed budgets decide, through check 4; 1 derived, not printed (40··: the rest of a division, check 4)
PASS  15  a second, independent PDF reader (pypdf) finds the same values                25 figures and 252 table values, as with pdf.js
```
