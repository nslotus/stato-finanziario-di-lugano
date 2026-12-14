# Method

How every number on the page is found, read, calculated and checked, and how you can check it yourself.

> **Italiano:** [`METODO.md`](METODO.md). The two files must be updated together: `npm run verify` (check 12) fails if
> their sections or the numbers they contain differ. Where in doubt, the code, which both describe, is the reference.

- [1. What the page shows](#1-what-the-page-shows)
- [2. From documents to page](#2-from-documents-to-page)
- [3. Sources and archiving](#3-sources-and-archiving)
- [4. How numbers are read](#4-how-numbers-are-read)
- [5. Definitions and calculations](#5-definitions-and-calculations)
- [6. Checks](#6-checks)
- [7. Where software assistance was used](#7-where-software-assistance-was-used)
- [8. Choices, limits and known differences](#8-choices-limits-and-known-differences)
- [9. Checking it yourself](#9-checking-it-yourself)
- [10. My taxes (Le mie imposte)](#10-my-taxes-le-mie-imposte)

Companion files: [`SOURCES.md`](SOURCES.md) (every document, with fingerprint), [`FIGURES.md`](FIGURES.md) (every figure,
with value and location), [`PROVENANCE.md`](PROVENANCE.md) (where the code and data come from), and the source maps in
[`method/`](method/), one per sector, written while each source was located and read.

## 1. What the page shows

**The sky.** Each of the City of Lugano's 72 spending lines of 2025 (the three-digit functions of the accounts, or two
digits where a function has no lines below it) is a star. Stars are grouped in ten slices, one per function (0 General
administration to 9 Finance and taxes).

- **Height** is the gap between what the line spent in 2025 (the final accounts) and what the 2025 budget planned. The
  horizon is the budget. Above it, the line spent more than planned; below it, less. The gap can be shown in francs or
  in percent.
- **Brightness and size** follow what the line spent in 2025.
- The same sky can be arranged **by department** (the City's seven *dicasteri*, their divisions and 85 cost centres),
  where the City's own explanations of each gap are quoted from its message on the 2025 accounts.

**The figures of each sector.** Opening a slice shows its groups of lines, its spending 2023–2027, and the other figures
of the sector (pupils, passengers, offences, jobs, debt and so on), each with its explanation, comparison, method and
sources. In the department view, each department shows its staff and gross salaries by service.

**The overview** ("Il quadro") brings the accounts together: total spending by year, revenue, spending by sector, the
operating result, investment and self-financing, the debt to 2033, the bonds, interest and repayments, how Lugano
compares with Ticino's municipalities, staff costs, and the datasets that are not published. Revenue, spending and the
result are those of the 2025 accounts, the year the sky shows; only the comparisons with the other municipalities use
2024, the latest year the canton publishes, and every sentence that gives an amount names its year (check 16).

**The page opens on the tiles** on every screen; on phones (up to 720 px wide) they are the only layout, and on a computer
the tiles and a sector's list sit side by side, with the sky one click away ("✦ Esplora il cielo"). The headline compares
2025 spending with the budget the Council approved; the tiles and lines with the Municipio's proposal, the only budget the
City splits by function. A first visit is offered a three-step tour (total, tiles, a line's card); the sky has its own
three steps. Neither starts or moves on by itself:

- **The sectors as tiles.** Each function (or department) is a rectangle whose area is its 2025 spending (a squarified
  treemap). Its colour is its gap in percent: grey on budget, warmer below, cooler above, at full strength from ±6%.
  The number in the tile is what it spent, in CHF million. A tile too small for its label is also listed under the map.
- **A sector** lists its lines from the largest gap to the smallest, each as a bar left (spent less) or right (spent
  more) of a line that stands for the budget, in francs or in percent. Lines with no budget are listed with what they
  spent and "not budgeted". For functions, the sector's figure per resident (2024) and its rank in Ticino are shown.
- **A line's card** gives budget, actual and gap, the City's explanation where there is one, the pages of the two
  messages and the sources, and opens the same full card as on a computer.
- **Ripartizione di un importo** ("Your franc") splits an amount typed by the reader in the proportions of 2025 spending by function (or
  department): amount × spending of the sector ÷ total spending. Each square is one franc in a hundred, rounded, so the
  squares may not add up to exactly 100. It shows proportions only: the City's spending is not paid for by taxes alone,
  and the amount is the reader's, not a tax bill.
- **The table** lists every line with spending or a budget, searchable by name or code, sorted by gap, spending or code.

Every figure is listed in [`FIGURES.md`](FIGURES.md).

## 2. From documents to page

```
sources/*            archived documents (PDF, Excel, CSV, HTML), each with its SHA-256 in sources/MANIFEST.json
   │  npm run build   src/build.ts and one module per sector (src/*.ts), with the readers in src/adapters/
   ▼
catalog/stars.json   86 figure records ("stars"), the overview chapters and relations
catalog/funzioni.json   spending by function 2023–2027 and the 72 lines of 2025 (budget and actual)
catalog/dicasteri.json  2025 budget and actual by department, division and cost centre, with the City's explanations
   │  npm run staff   src/personale.ts
catalog/personale.json  staff units and gross salaries by department and cost centre (2025 actual)
   │  npm run site    src/site.ts
   ▼
docs/data/data.js       every number the tiles, lists, sky and table are drawn from (read first)
docs/data/data-more.js  what only a card or the overview shows: explanations, methods, sources, comparisons, the City's
                        texts (read right after the first screen; src/sitedata.ts splits and joins the two exactly)
docs/index.html         the page; docs/assets/app.js and phone.js only read the two data files and contain no number
   │  npm run docs    src/docs.ts
   ▼
SOURCES.md, FIGURES.md   generated tables (and FONTI.md, CIFRE.md in Italian)
```

Seven files come from a separate public project, [`nslotus/dati-di-lugano`](https://github.com/nslotus/dati-di-lugano),
which reads the City's financial PDFs (debt, results, bonds, schools, mobility). They are archived here under names that
carry the abbreviated commit they were taken from (for example `dati-di-lugano@8c1fd28-debt-profile.json`; full commit IDs
are in [`PROVENANCE.md`](PROVENANCE.md)): the commit records where each file came from, its SHA-256 in the manifest
pins it, and `npm run verify:online` (§6.4) downloads them again from that commit and compares their SHA-256. How they were made is documented in that project's
[`METHODOLOGY.md`](https://github.com/nslotus/dati-di-lugano/blob/main/METHODOLOGY.md) and
[`TRACE.md`](https://github.com/nslotus/dati-di-lugano/blob/main/TRACE.md). That project is archived (read-only) since
22 October 2026, so the pinned links keep working; its open questions about missing data are now this repository's issues.

Vocabulary in the code: a **star** is one figure record; a **constellation** is a sector; the **anchor** of a sector is
its spending per resident; the **ledger** is the set of overview chapters; in the staff tables, a **planet** is a
department and a **moon** one of its services.

## 3. Sources and archiving

Every document is kept in [`sources/`](sources/) exactly as it was downloaded. [`sources/MANIFEST.json`](sources/MANIFEST.json)
records for each one: the file, the original URL, the publisher, the time it was retrieved, its size and its SHA-256
fingerprint. [`SOURCES.md`](SOURCES.md) lists them with the number of figures that cite each.

- Rebuilding never downloads anything: the build reads the archived files only.
- A document is never edited. If a publisher issues a new version, it is archived as a new file and the figures that use
  it are rebuilt.
- Some original links no longer return the same file (for example a page that has been updated). The archived copy and
  its fingerprint are what the figures were read from; `npm run verify:online` (§6.4) shows which links still serve it.
- What the fingerprints prove: a file is byte for byte the one recorded in the manifest, so an accidental change, or a
  change to a file alone, is caught, and anyone who downloads a document can confirm it is the one the figures were read
  from. They do not prove who archived it or when: the manifest sits in the same repository, so whoever can commit can
  change a file and its SHA-256 together. That is visible only in the repository's commit history, which is the record
  of what was archived and when; the retrieval times in the manifest are the archiver's statement, not a timestamp.

Every figure record cites at least one archived file and a **locator**: the sheet, row and column of a spreadsheet, or
the page (PDF page number, first page = 1) and the printed words of a PDF.

## 4. How numbers are read

**Spreadsheets** (Canton of Ticino, federal offices). Sheets are found by their title, rows by the municipality's name or
number, columns by their header text, never by position, so a reordered file fails loudly instead of being misread. The
canton's municipal accounts are in CHF thousands. Municipalities are joined on the 2024 register of 106 municipalities by
their federal number; the few name differences are listed explicitly in `src/adapters/municipalities.ts`.

**PDFs** (City messages, presentations and reports). The text of the needed pages is taken with pdf.js
(`src/adapters/pdf.ts`). Values are read with patterns that match the printed words around them (a row label, a
sentence) and the position of the value in its row (for example actual, budget, difference). The value is taken as
printed; nothing is retyped. Where a table prints a total, the parts are added up and must match it.

**City financial PDFs read upstream.** Some figures from the City's accounts presentations, budget releases and school and
mobility releases were read in `dati-di-lugano` with a language model that may only *choose* among the numbers that code
has already found in the document; it never writes a number. A figure was accepted at a pooled probability of at least
0.8; the others were checked by hand. Each of those figures is listed with its page and printed line in that project's
[`TRACE.md`](https://github.com/nslotus/dati-di-lugano/blob/main/TRACE.md). On this page they are: the debt figures and
debt path, the budget-against-actual table of 2024 and 2025 (read from the table by position, no model involved), the
schools' pupils and classes, the TPL and PubliBike figures, and the bond interest schedule (computed from the bond terms).

## 5. Definitions and calculations

| Term | Meaning on the page |
|---|---|
| Budget 2025 by function | The Municipio's proposal, as printed by function in the 2025 budget message. The Council changed the total by CHF 100,000 in one department, which the table by function does not allocate; the overview shows both totals. |
| Actual 2025 | The final accounts in the City's message on the 2025 accounts (April 2026). |
| Spending | Total spending in the City's accounts (group 3): CHF 490.7 million in 2025, against CHF 497.5 million in the approved budget. The City's recap and the budget-against-actual table give operating spending (CHF 473.6 million), which leaves out financial spending (13.8, mostly interest) and internal charges between services (3.3). The City's own headline, "total effective spending" of CHF 487.4 million (against 494.2 budgeted), is total spending without internal charges. Comparisons with the other municipalities use the same total for 2024 (CHF 485.1 million). The 2026 budget is published only as a total (CHF 505.7 million, 2027 budget message), not by function. |
| Gap | Actual − budget, in CHF million, and (actual − budget) ÷ budget in percent. |
| Net gap | The cost gap less the revenue gap: (actual cost − actual revenue) − (budgeted cost − budgeted revenue). Revenue is the RICAVI column of the same rows of the functional tables, or row 4 of each centre's table in the department view; the build checks that lines add up to their groups, functions and total, and centres to their division and department. Centre 2010 (Imposte comunali) counts the CHF 258.0 million tax yield in its actual revenue but not in its budget; it is taken out, as in the department table (2025 accounts, p. 40). The budget's table by function leaves the tax yield out altogether (CHF 258.0 million, p. 40), while the accounts book it on line 910: it is added to 910's budget revenue, and the build checks that budget revenue by function then equals the approved budget's revenue, CHF 473'506'270 (p. 50), to the franc. Aviation (632), for example: cost +1.52, net −0.04. Every card explains the net gap in one visible line. |
| Cantonal, consortium | A line is tagged "cantonale" when a cited document says the Canton sets or calculates its amount (412, 421, 512, 522, 532, 930), and "consortile" when it is paid to a consortium of municipalities in which the City has a share of votes and costs, as listed in the 2025 accounts (p. 33): 162 civil protection, 422 Croce Verde, 741 river works. In both cases the cited accounts must make up at least 90% of the line (`src/vincoli.json`). Wastewater (720) is 78% consortia, so it is not tagged. Other lines are not tagged because the City does not publish its spending by legal basis (missing data #2), not because they are the Municipio's choice. |
| Why? | Every line whose actual is at least CHF 1 million or 25% away from its budget (24 lines: 12 by function, 12 by department) has a note in `src/perche.json`: the City's own words, quoted with their page, or, where the City gives no reason, the pages that were read. What this repository found itself (for example that 710 Water supply holds a CHF 4.16 million allowance for doubtful tax receivables) is marked "calculated here, not by the City". The same kind of note, "Why? Revenue and net", explains every large net gap: at least CHF 1 million or 25% of the net budget, where the line has no cost note or its revenue itself moved by CHF 1 million (or by 25% and at least CHF 0.1 million). That is 17 lines, e.g. 720 wastewater, where the sewer charge came in CHF 4.45 million short because charges paid twice in 2023 were credited back to AIL. |
| Per resident | Divided by Lugano's 63,629 permanent residents at 31 December 2024 (federal definition), the base the canton uses for all 106 municipalities. The City publishes higher counts of its own (64,430 in its register; 68,507 including secondary residents); they are not used because they do not exist for the other municipalities. Per resident is not per taxpayer. |
| Rank | Lugano's position among Ticino's 106 municipalities, 1 = highest value, with the median. Ranks compare Ticino only. Figures are ranked only where a comparison means something for a resident; the method of each figure says when it is not. |
| Canton indicator rank | In the canton's indicator table (overview, "How it compares in Ticino") rank 1 is the best value on the canton's scale, so the same position can read 96th there and 11th highest among the figures. The check in §6 confirms they agree. |
| official / derived | *official*: printed by the publisher. *derived*: calculated here from official numbers; the method of the figure gives the calculation. |
| Estimate | Marked as such on the page, never presented as a City figure (for example the end-2026 debt implied by the budget). |
| Tax revenue for the year | In the accounts, the year's tax revenue is the City's estimate: final assessments come from the Canton in later years, sometimes after three or more years (2025 accounts, p. 57). For 2024, by the end of August 2026, 91% of the assessments for individuals and 73% of those for companies had been issued (2027 budget message, p. 46). Differences do not reopen that year's accounts: they appear in later years as windfall assessments (sopravvenienze d'imposta), positive or negative. The 2025 accounts therefore remain the official figure; the windfalls booked in 2025, CHF 63.4 million (41.0 individuals + 22.3 companies, pp. 50 and 58, sum calculated here), relate to earlier years. |

**Drawing rules** (no effect on any number): the height of a star is compressed so that large and small gaps both stay
visible; any non-zero gap starts a few degrees off the horizon; lines whose gap rounds to zero (under CHF 5,000, or 0.05%
in percent) are drawn as diamonds on the horizon; lines with neither budget nor spending are not drawn, but stay in the
table.

## 6. Checks

There are three layers. Each one stops with an error instead of producing a doubtful number.

### 6.1 While reading the sources (`npm run build`, `npm run staff`)

The sector modules and readers contain about 270 conditions that stop the build. The main kinds:

| Kind of check | Examples |
|---|---|
| The parts add up to the printed total | lines of a function add up to the function (budget and actual); two-digit health functions add up to function 4; school sites add up to the canton's printed total; staff of each department add up to the department and the City total; the plan's asset sales add up to its yearly proceeds |
| Printed differences hold | in the budget-against-actual tables, actual − budget = the printed difference, to the cent |
| Two sources agree | the canton's population equals the cantonal statistics office's for every municipality; account 340 read here equals the value used upstream; the canton's own net debt per resident implies the same population for Lugano |
| Joins are complete | all 106 municipalities match across files; every figure has a source; every link between figures resolves |
| The document says what is expected | a row label, sentence or header that is not found stops the build instead of reading a neighbour |

The source maps in [`method/`](method/) list the checks of each sector next to its sources.

### 6.2 While building the page (`npm run site`)

`src/site.ts` checks that the lines of each function add up to it (budget and actual), that the cost centres add up to
their divisions and departments and that departments add up to the same total as functions, that revenue minus spending
equals the 2024 result, that the functions add up to the yearly totals 2023–2027, that every figure of the catalogue is on
the page, that every relation has the comparisons it needs, that the bond shares of the debt recompute, that every name
has an English name, and that every source cited is in the manifest.

### 6.3 `npm run verify` (also run on every change by GitHub Actions)

**Independence.** Checks 4 to 7 and 9 recompute from the page's data with their own code, not the build's, so a mistake
in the build cannot hide itself. Checks 8, 13 and 14 read the PDFs with pdf.js, the reader the build also uses, but
with methods of their own: a value is found by its row's code and its column's heading, or by the arithmetic the City
prints on the same row (difference = actual − budget, and the same against 2024), not by the build's position rules.
Check 15 repeats checks 8 and 13 with **pypdf**, a separate PDF reader written in Python that shares no code with
pdf.js, and for the table of 2025 spending it uses no column positions at all: in each row the costs are the amount
that the row's own arithmetic (costs − revenue = −balance) allows. A fault in either reader would therefore have to
produce the same wrong number in two unrelated programs to pass. Check 11 proves that the files can be reproduced
exactly from the archived sources; it does not by itself prove that they are correct, which is what the other checks
are for. The committed files were generated with Node.js 26.15.0 (`.nvmrc`), and GitHub Actions uses the same version.

**Coverage.** Every official figure read from a PDF (36: 27 figure records and 9 figures of the overview), every line, group and function of the 2025 table and the
City's total in both messages (252 values), and every department, division and cost centre of the 2025 accounts (111
units; the 9 divisions that have both a table of their own and a row in their department's overview are compared in
both) is compared with its printed page. A number is found only as a whole number, never inside another ("675" does not
match "1'675"). For the 36 figures, being printed on the page is not enough: each must be printed where its **anchor**
says ([`src/anchors.json`](src/anchors.json)), that is the text printed around the value, with a word that says what the
number is, copied from the page and compared without spaces (the two readers space numbers differently). A value the
page prints more than once is so tied to the right place: 2.00% unemployment in 2024 and in 2025, 287 requests and 287
accepted requests, 1,774 assistance cases in 2017 and in 2025, PM10 at 13 in 2024 and 14 in 2025. For 9 figures the
label is a heading on the page rather than a word next to the value (for example the division tables of the 2027 budget
message, where the anchor fixes the row and the columns and the heading the division); one total the document does not
print, planned asset sales, has only its heading, and its printed parts are checked. The only value of the department view not printed as such is `40··`, the
part of division 40 Spazi urbani that its centres' tables do not cover: it is the division's printed total minus its
centres, and check 4's sums cover it.

**Tolerances** are set just above what rounding allows, and the largest difference actually found is given.

| # | Check | What it compares | Tolerance |
|---|---|---|---|
| 1 | Sources match their fingerprints | size and SHA-256 of every archived file against the manifest; file names match exactly, including case. This is the archive; what the URLs serve today is compared by `npm run verify:online` (§6.4) | exact |
| 2 | Citations | every file cited is archived; every archived file is cited; nothing else is in `sources/`; every figure divided by residents, or whose text gives Lugano's resident population, cites where that population comes from (the USTAT population table, or the Canton's appendix, tab8, which prints the same numbers for all 106 municipalities) | exact |
| 3 | Upstream pins | each file from `dati-di-lugano` names the commit of its URL (the name and the URL agree; the bytes the commit serves are compared by `npm run verify:online`) | exact |
| 4 | Sums | lines → groups → functions, centres → divisions → departments (actual and budget), functions = departments (actual; the budget differs by the Council's CHF 100,000 change, allocated by department only), functions → yearly totals, percentages recomputed | CHF 0.05 (found: CHF 0.01); yearly totals printed in other documents CHF 2 (found: CHF 1.42) |
| 5 | Budget against actual | actual − budget = printed difference, 18 rows | CHF 0.05 (found: 0) |
| 6 | Ranks and medians | every rank and median recomputed from the 106 values; Lugano's value equals the figure | exact (median 1e-6) |
| 7 | Canton indicator rank | canton rank = 106 − page rank + 1 for net debt per resident | exact |
| 8 | Printed where its anchor says | every official figure read from a PDF is printed where its anchor says (the printed text around the value, with a word naming it): on its cited page, within its cited pages, or anywhere in the document when the locator names no page (in francs, thousands or millions); a total the document does not print (planned asset sales, 306.1 mio) must equal the sum of a series of the record, each part printed on a cited page, under its printed heading | as printed |
| 9 | Names and sources | every Italian name has an English name; every source locator and publisher the page shows has an Italian version; none is unused | exact |
| 10 | Hygiene | no keys, tokens, personal paths or private addresses in the repository | — |
| 11 | Rebuild | `build`, `staff` and `site` run again from the archived sources give byte-identical files | exact |
| 12 | Docs | `SOURCES.md`, `FIGURES.md`, `FONTI.md` and `CIFRE.md` are what `npm run docs` generates; `METODO.md` and `LEGGIMI.md` have the same sections and numbers as `METHOD.md` and `README.md` | exact |
| 13 | The table on the page | each of the 72 lines, 43 groups and 10 functions, and the City's total, in the 2025 budget (pp. 221–223) and the 2025 accounts (pp. 238–239): the number in the COSTI column of the row with its code; a row without cost has that column empty. With check 4, the lines are tied to the City's own printed totals | CHF 0.006 (to the centime) |
| 14 | Departments on the page | each cost centre and division with a table of its own: row 3 (spending) of its table in the 2025 accounts, read through the row's printed arithmetic; each department and division: its row in the department's overview table, by the columns' headings | CHF 0.006; the row's arithmetic CHF 0.015 and 0.01 percentage points |
| 15 | Second reader | checks 8 and 13 again with pypdf; for the table, the costs found by each row's arithmetic only | as checks 8 and 13 |
| 16 | Years | every sentence of the overview's chapters (introductions, chart captions, notes, the debt notes and the note on total spending by year) that gives an amount names its year, in Italian and English | exact |
| 17 | Why? | every line over the threshold has a note and no other line does, for the cost gap and for the net gap; every quote is printed on its cited page, letter by letter, found by pdf.js and by pypdf; the same for the cantonal tags, whose account amounts must also be printed on their pages and make up at least 90% of the lines | exact |

Check 14 reports what it finds in the source as printed: in centre 4101 (Servizi generali, division 41 Polizia) the two printed
differences do not recompute from the printed amounts (both are CHF 16.97 off, as if the actual were CHF 4'948'323.76
rather than the CHF 4'948'306.79 printed); the page uses the printed actual. In six new centres without a 2024 column
(1213, 1214, 1230, 1231, 1232, 1401) a row's arithmetic alone allows two readings; check 14 accepts either, and check 4
decides: the centres' budgets must add up to their division's budget, which check 14 reads from the printed overview.

**Would the checks fail?** `npm run verify:selftest`, also run by GitHub Actions, plants 28 known errors one at a time
and requires the expected checks to fail: a line's budget off by CHF 1,000; a line's actual read from the revenue
column; two lines' actuals swapped within a function (check 4's sums still pass; checks 13 and 15 fail); a cost
centre off by CHF 10; a department's budget off by CHF 1,000; a new centre's budget read the other way its row allows
(check 14 passes; check 4 fails); a figure off by one unit, on its page and across its pages (675 road accidents read as
676); a figure read from the wrong column of its row (PM10 in 2025 read as 2024's 13, printed in the same row: check 8
accepted it before the anchors); a figure's anchor removed; a part of a printed list misread with its total; a rank off by one; a printed difference, the canton's rank, an
English name or an Italian source note, a source's fingerprint and an upstream commit changed; an amount in the overview without its year; a large gap's note removed; one word of a City quote changed; a cantonal account amount changed by one franc; a large net gap's note removed; a stray file in `sources/`; a per-resident amount in a figure's text without the population's source; an API key or a staff name from a PDF's metadata in a file; a number changed in this file but not in `METODO.md`. The repository's files are restored after each case.

Checks 15 and the self-test need Python 3 with pypdf, pinned by hash in
[`requirements-verify.txt`](requirements-verify.txt).

The result of the last run is in [`CHANGELOG.md`](CHANGELOG.md).

### 6.4 `npm run verify:online` (by hand, not in GitHub Actions)

`npm run verify` works offline: check 1 proves that each archived file is the one the manifest fingerprinted, and check 3
that each pinned file names the commit of its URL. Neither looks at what the URLs serve today. `npm run verify:online`
does: it downloads every file of the manifest again (about 134 MB, one at a time, nothing written to disk) and compares
its SHA-256 with the manifest. Each file is *same*; *changed* (the publisher replaced the document: the archived copy
stays the evidence for the figures, and the new one has to be read before any figure is updated); *live* (a web page or
a data export that changes by design, of which the archive is a dated snapshot); *unreachable*; or *not fetched* (the
query endpoint of the commercial register, whose query is archived as a `.rq` file). It fails only if a file pinned to a
commit of `dati-di-lugano` differs from its SHA-256 or cannot be fetched, since those are pinned to specific commits. GitHub Actions does not run it, so
that a publisher's server being down does not block a change.

Last run, 14 December 2026: of the 76 files, 68 were the same, among them the 7 pinned files. One spreadsheet had been
replaced by its publisher (`ustat-T_030204_040.xlsx`, the Canton's statistics office: minor STAF revision of 2024–2025
values, Lugano 2025 from 15'698 to 15'699); 2 web pages had changed, as pages do; 3 servers did not serve the file that
day (TLS certificate error, HTTP 500 and 403); the 2 files of the commercial register's query were not fetched.

## 7. Where software assistance was used

- **Upstream extraction.** As described in §4, some figures from the City's PDFs were read in `dati-di-lugano` with a
  language model that only chooses among numbers found by code; those choices are listed page by page in its `TRACE.md`.
  Nothing in this repository needs a model or a key to rebuild.
- **English names.** The accounts give the names of lines, groups and departments in Italian only. The English names in
  [`translations/labels-en.json`](translations/labels-en.json) were drafted with an AI assistant and are unofficial (see
  [`translations/README.md`](translations/README.md)). Italian remains the reference.
- **Italian source notes.** Where each figure comes from (sheet, row, column, page) is recorded in English, the language of
  this repository's documents. The Italian page shows those notes in Italian, from
  [`translations/sources-it.json`](translations/sources-it.json), drafted with an AI assistant: the document's own words,
  page numbers, codes and data field names are unchanged (every Italian note keeps the same numbers as its original).
- **[`METODO.md`](METODO.md) and [`LEGGIMI.md`](LEGGIMI.md)** are translations of this file and of `README.md`, drafted
  with an AI assistant, to be reviewed by a native speaker.
- **Code and texts.** The code and the explanatory texts were written with the help of an AI coding assistant. That is
  why no number is typed by hand: every number is read by code from an archived document, and the checks above, which
  anyone can run, are what the figures rest on.

## 8. Choices, limits and known differences

- The canton publishes municipal accounts about 14 months after year end, so comparisons with other municipalities use
  2024; the City's own 2025 accounts are used for 2025.
- Ranks are within Ticino only, not Switzerland-wide.
- Above or below budget is not good or bad by itself: it can be a saving, work not done, or a growing need. The page says
  so, and never colours a gap as good or bad.
- The financial plan 2026–2033 is the Municipio's intention, presented to the Council for information; it is not voted.
- Bond figures are the bonds' terms (ISIN, coupon, maturity, volume); no market prices are collected or shown.
- Where two City documents round the same number differently, the figure uses the one it cites and the source map notes
  the difference (for example [`method/OUTLOOK-SOURCES.md`](method/OUTLOOK-SOURCES.md)).
- Where two City documents give different figures for the same thing, the page uses the one the City's own arithmetic
  supports and names the other. Net investment in the 2026 budget: the 2026 press release says CHF 263.5 million; the
  financial plan (262'398'000) and the 2027 budget message (262.4) agree with each other and with the 2026 overall result
  (self-financing 21.6 − 262.4 = −240.8). The page uses 262.4 everywhere and mentions the release's 263.5 in the overview.
- The choices made while mapping each source (what was included, rejected and why) are recorded in the source maps in
  [`method/`](method/).

## 9. Checking it yourself

```
npm ci             # installs the locked dependencies
npm run verify     # all checks, including a full rebuild from the archived sources (a few minutes)
npm run verify:online   # downloads every source again and compares it with its fingerprint (about 134 MB)
```

To check one figure by hand: find it in [`FIGURES.md`](FIGURES.md), open the archived file in [`sources/`](sources/) at the
locator given, and compare. To check a file is the one published: compute its SHA-256 and compare it with
[`SOURCES.md`](SOURCES.md); the original link is there too.

If a number is wrong, please open an issue with the figure, what you expected and where you read it.

## 10. My taxes (Le mie imposte)

The "Imposte" tab splits a municipal tax amount that a visitor enters across the City's functions and lines. It is an
estimate, not a tax assessment. Everything is calculated in the browser: nothing typed is sent or stored, and nothing goes
into the address unless the visitor shares a link, which then carries the amount in whole francs. The data are
`docs/data/tax.js`, generated by `npm run tax` (`tools/build-tax.mjs`, checked by `tools/check-tax.mjs` and
`tests/tax-calc.test.mjs`); the design notes are in [`spec/`](spec/).

**The tax.** Municipal tax = cantonal base tax × the municipal multiplier. Lugano's multiplier is 77% for individuals and
82% for companies in 2025: Preventivo 2025 (message no. 12068), §5.2 p. 47 and the Council's resolution p. 205; Consuntivo
2025 (message no. 12700), pp. 13 and 57; the Canton's table of municipal multipliers. In 2026 it is 80% and 85% (the same
table; the City's press release of 23.10.2025). The tax goes into the City's single pot: the accounts do not say which
franc paid for which service, so the page shows proportions of the 2025 accounts, not where a franc went.

**The split.** Two bases, net by default:

- net: a line's share = (its cost − its own revenue) / the sum of the positive net costs. Own revenue is what the line earns
  itself (fees, refunds from the Canton, grants). 62 of the 72 lines have a positive net cost and share a pool of CHF
  384.63 million. 9 lines earn more than they cost (among them 910 Taxes without the tax yield, 961 Interest and 969
  Financial assets) and line 970 has no figures: they get no share.
- gross: a line's share = its cost / the total cost of CHF 490.69 million, as "Ripartizione di un importo" does by function.

The francs are rounded so the rows add up exactly to the amount: in centimes below CHF 100, in whole francs from CHF 100.

**The identity that ties it to the accounts** (Consuntivo 2025, p. 40; `npm run tax` checks it to the cent): costs
490,690,409.88 − revenue without the tax yield 256,425,326.79 = fabbisogno (the need to be covered by tax)
234,265,083.08. The positive net costs (384.63 million) less the offsets of the lines that earn more than they cost
(−150.37 million) give the same 234.27 million. The tax yield of 258.0 million (pp. 12 and 57) less the fabbisogno is
the surplus of 23.7 million (p. 12).

**Lines set by the Canton or a consortium.** The lines the page tags "cantonale" or "consortile" receive 35.3% of the net
split (as `npm run tax` prints). A line without the tag is not necessarily the Municipio's choice: the City does not
publish the legal basis of each expense.

**Not modelled.** Which franc paid for which service. The cantonal tax, the federal tax, church tax and social
contributions, which fund other things. Deductions, the tax brake (*freno fiscale*), the personal tax and the municipal
property tax, which shape a tax bill but not its split. Income that belongs to no service (withholding tax, windfall
assessments), which is not assigned to any line and lowers every share in the same proportion. An estimate of the tax from
taxable income and wealth, which is not built. A 2026 bill (multiplier 80%) is split with the 2025 proportions, because
the 2026 accounts do not exist yet.
