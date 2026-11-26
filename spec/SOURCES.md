# Sources, what was verified, what was not

Verified on 2026-11-26 (Europe/Zurich) by reading the primary documents. Local copies of the PDFs used for checking are in `src/` (not part of the deliverable; do not commit them).

## Verified against primary sources

| fact | value | source (URL), page |
|---|---|---|
| Lugano municipal multiplier 2025 | **PF 77%, PG 82%** | Preventivo 2025, Messaggio municipale no. 12068, §5.2 p. 47 and Council resolution p. 205: https://www.lugano.ch/dam/jcr:e41cc168-7d55-48fe-ae68-48517ff418aa/messaggio-preventivo-2025.pdf · Consuntivo 2025, no. 12700, pp. 13, 57 ("applicando il moltiplicatore d'imposta del 77% per le PF e 82% per le PG"): https://www.lugano.ch/dam/jcr:ba72012d-214d-44e7-b29c-f94db736fe98/20260423-consuntivo-2025-messaggio.pdf · Canton Ticino, Divisione delle contribuzioni, table of municipal multipliers: https://www4.ti.ch/dfe/dc/sportello/moltiplicatori-comunali (Lugano 2025: 77 / 82) |
| Lugano multiplier 2026 | PF 80%, PG 85% | same DC table (Lugano 2026: 80 / 85); City press release 23.10.2025 ("moltiplicatore all'80% (+3 punti)", "all'85% (+3 punti)"): https://www.lugano.ch/dam/jcr:0a793cce-fba0-4c83-b596-e65560732832/20251023-cs-preventivo-2026-piano-finanziario-2026-2033.pdf |
| Why the multiplier is differentiated | From 2025 municipalities may set separate PF and PG multipliers (cantonal tax reform, message 7684) | Consuntivo 2025 p. 57; Circolare SEL n. 7/2024: https://www4.ti.ch/fileadmin/DI/DI_DI/SEL/Comuni/Circolari/2024/Circolare_SEL_7_2024.pdf |
| Municipal tax = cantonal base tax × multiplier | | DC page above ("Essa è calcolata applicando il moltiplicatore comunale all'imposta cantonale base"); DFE circular to municipalities, Dec 2021 (Art. 276 LT): https://www4.ti.ch/fileadmin/DFE/DC/DOC-DIRMUNICIPI/dirmu_2021_01.pdf |
| What the municipal notice must show | cantonal base tax, multiplier, municipal tax, property tax if any, personal tax (individuals), legal remedies | same circular, §5.1 (Art. 295 LT) |
| Tax yield (gettito) 2025 | CHF 258.0 mio = PF 209.0 + PG 49.0; same at budget | Consuntivo 2025 pp. 12, 57; Preventivo 2025 p. 47 |
| Fabbisogno 2025 (actual) | CHF 234'265'083.08; costs 490'690'409.88 less revenue without gettito 256'425'326.79 | Consuntivo 2025 p. 40 (§7.2). Rebuilt from the site's 72 lines to the cent |
| Surplus | CHF 23.7 mio (gettito 258.0 − fabbisogno 234.27) | Consuntivo 2025 p. 12 |
| Tax revenue structure | group 40 = 381.02 mio: PF 295.68, PG 71.32, other direct 13.64, possession/spending 0.38 | Consuntivo 2025 p. 50 |
| Budget "fabbisogno" definition | "fabbisogno da coprire mediante imposte" 281.9 mio; arithmetic multiplier 85.11% | Preventivo 2025 pp. 12, 18, 47 |
| Ticino income tax scales 2025 (Art. 35 LT) | scales A and B as in `schema.json`/`tax.js` | Bollettino ufficiale delle leggi n. 36, 8.11.2024, pp. 274–275: https://www4.ti.ch/fileadmin/DFE/DC/DOC-TRIBUTARIA/2025/D-BU_036-DE_Imposizione_PF_2025.pdf |
| Wealth tax scale (Art. 49 LT), exempt minimum CHF 200'000, tax brake Art. 49a | | ESTV/AFC Foglio cantonale TI: https://www.estv.admin.ch/dam/fr/sd-web/3a0uXxSoTvU5/ti-it.pdf |
| 2026 top income-tax rate 14.0% (2025: 14.5%) | | same Foglio cantonale (Art. 309g LT); Bollettino ufficiale 34/2026: https://www4.ti.ch/fileadmin/DFE/DC/DOC-TRIBUTARIA/2026/DE_Persone_fisiche_2026_7_10_2026.pdf |
| Line figures (cost, revenue, budget) | 72 lines; all revenue and costs equal the site's `D.lines` | Consuntivo 2025 pp. 238–241; the site already verified them against the PDFs; I re-derived the sums |

## Not verified (say so, or check before relying on it)

1. **Estimator, last "in avanti" category.** The table's inner rows follow the marginal rule (each rate applies to the slice above the previous bound); the open top category is assumed to follow it too. Not confirmed with the cantonal calculator. All estimator outputs are unverified against the official calculator (BUILD step 13 has the comparison table).
2. **Wealth-tax rounding** ("frazioni inferiori a CHF 1'000 non sono computate") is taken from a public initiative text that quotes Art. 49 cpv. 3, not from the consolidated law. Check the current LT.
3. **Personal tax amount** (CHF 40 per adult per year) comes from a 2021 DFE circular; I did not re-check the current amount and the copy does not state it.
4. **How the bill labels the amount.** The law (Art. 295 LT) lists what the municipal calculation must contain, but I have not seen a 2025/2026 Lugano notice, so the copy says "il calcolo dell'imposta comunale che vi invia il Comune" instead of quoting a field name. Have someone compare it with a real notice.
5. **Which bills the calculator is for.** 2026 provisional instalments use the 80% multiplier; the shares come from the 2025 accounts. The copy says so; I did not check how Lugano words the instalment bill.
6. **Dicastero (department) level.** Not built. The same method works (the site's `D.org` has costs and revenue) but department 2 has a negative fabbisogno (−64.99 mio) because the other tax receipts are booked there, so it needs a decision first.
7. **Per-line legal basis.** Only the nine lines the site already tags are flagged cantonal/consortium; other lines may also be set by the Canton or a consortium (the City does not publish this: missing-data item #2 on the site).
8. **Interpretation risk.** Spreading a tax pro rata is an illustration, not an accounting fact: the City's accounts do not trace francs to services. The copy says this; keep it.
9. The five copy strings that name a number (35%, 77%, 82%, 80%, 85%) are the only hard-coded-looking values; they are filled from `TAX`, never typed into `app.js`. Check that in review.

## Observations about the site's data that surfaced while doing this

* Line 769's label is cut off in the City's own table ("Altri tipi di lotta contro l'inqui"); the site shows it as is. The English map says "Other pollution control".
* `D.lines[910].rc25` (380.83 mio) includes the 258.0 tax yield; the calculator must subtract it (the generator does), exactly as the site's `rnote` for 910 says.
* The cantonal/consortium tags 512, 522 and 532 all cite the same accounts figure (CHF 39.0 mio, the three lines together); correct as a group, but a per-line reading of `cant.accounts[].chf` would triple-count it.
* `Il tuo franco` uses `type="number"`, which cannot hold `1'234.50`; the new input must be `type="text" inputmode="decimal"`.
