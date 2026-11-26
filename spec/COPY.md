# UI copy for "Le mie imposte / My taxes" (IT + EN)

Paste-ready for `assets/app.js`: `T.it.tax` and `T.en.tax` (the same place as `T.it.ph`). Same tone as the site: plain, no verdicts, "voi" form in Italian ("Inserite", "Toccate"), "you" in English. Money is formatted with the page's `n()` (de-CH): CHF 4'000, CHF 1'234.50.
Placeholders are template functions, like the rest of `T`. Every string that goes into `innerHTML` is either plain text passed through `esc()`, or one of the few `<b>` strings marked *(html)*.

Principles the copy follows: (1) say it is an estimate and what it is not, before the result; (2) say that nothing leaves the browser, next to the input; (3) never say "your franc paid for X", say "corresponds to"; (4) state the year in every sentence that has a number; (5) flag lines the canton or a consortium sets; (6) give the sources and the method one tap away.

## Italian: `T.it.tax`

```js
tax: {
  tab: "Imposte",
  title: "Le mie imposte",
  eyebrow: "Imposta comunale · conti 2025",
  lede: "Quanto avete pagato di imposta comunale a Lugano? Inseritelo e vedete come si ripartisce tra i servizi della Città, in base ai conti 2025.",
  privacy: "Il calcolo avviene nel vostro browser. Nessun importo viene inviato, salvato o registrato.",
  modes: { bill: "Ho la notifica", estimate: "Stimatemela (sperimentale)" },
  amountLabel: "Imposta comunale pagata (CHF)",
  amountHelp: "La trovate nel calcolo dell'imposta comunale che vi invia il Comune: indica l'imposta cantonale base, il moltiplicatore e l'imposta comunale. Non l'imposta cantonale né quella federale.",
  amountPlaceholder: "per esempio 4'200",
  presets: [1000, 2500, 5000, 10000],
  clear: "Cancella",
  echo: (v) => `Letto come CHF ${v}`,
  errors: {
    empty: "Inserite un importo in franchi.",
    invalid: (raw) => `Non riesco a leggere «${raw}». Provate così: 4'200 oppure 4200.50.`,
    negative: "L'importo non può essere negativo.",
    toolarge: "L'importo è troppo grande: il massimo è CHF 1'000'000'000.",
    zero: "Con CHF 0 non c'è nulla da ripartire.",
    big: "Importo molto alto: controllate di aver inserito franchi, non centesimi."
  },
  lede2: (amt, a, b) => `Dei vostri CHF ${amt} di imposta comunale, CHF ${a.v} corrispondono a «${a.n}» e CHF ${b.v} a «${b.n}».`,
  live: (amt, k, top) => `Aggiornato: CHF ${amt} ripartiti su ${k} voci. La più grande: ${top.n}, CHF ${top.v}.`,
  levels: { functions: "Per funzione", lines: "Per voce" },
  bases: { net: "Costo netto (consigliato)", gross: "Spesa lorda (come «Il tuo franco»)" },
  basisHelp: {
    net: "Ogni voce pesa quanto costa alla Città dopo i propri ricavi (tasse di utilizzo, rimborsi del Cantone, sussidi).",
    gross: "Ogni voce pesa quanto spende, senza tener conto dei propri ricavi. È il metodo di «Il tuo franco»."
  },
  cols: { name: "Voce", share: "Quota", chf: "CHF", more: "La voce" },
  share: (p) => `${p}%`,
  mandatedTag: "cantonale / consortile",
  mandated: (chf, p) => `CHF ${chf} (${p}%) corrispondono a voci il cui importo è fissato o calcolato dal Cantone o da un consorzio di comuni, non dal solo Municipio.`,
  mandatedNone: "Una voce senza il segno non è per forza una scelta del Municipio: la Città non pubblica la base legale di ogni spesa.",
  offsets: "Non ricevono quota le voci che incassano più di quanto costano (per esempio l'elettricità e gli interessi attivi). Anche le altre entrate non legate a un servizio, come le imposte alla fonte e le sopravvenienze d'imposta, non sono assegnate a nessuna voce: abbassano la quota di tutte nella stessa misura.",
  noShare: "Questa voce incassa più di quanto costa: non riceve quota.",
  sheetLine: (amt, chf, p) => `Dei vostri CHF ${amt}, circa CHF ${chf} (${p}%) corrispondono a questa voce.`,
  howT: "Come è calcolato",
  howText: (m) => `L'imposta comunale è l'imposta cantonale base moltiplicata per il moltiplicatore del Comune: nel ${m.year} è ${m.pf}% per le persone fisiche (${m.pg}% per le giuridiche). Finisce nella cassa unica della Città: i conti non dicono quale franco ha pagato quale servizio. Per questo lo strumento mostra una proporzione: per ogni voce si prende il costo meno i ricavi propri, e lo si divide per la somma di questi costi netti. Esempio: ${m.ex.n} costa ${m.ex.c} milioni e incassa ${m.ex.r}: costo netto ${m.ex.net} milioni su ${m.pool}, cioè il ${m.ex.p}%. CHF ${m.ex.amt} × ${m.ex.p}% = CHF ${m.ex.chf}.`,
  limitsT: "Che cosa questo strumento non dice",
  limits: [
    "Non dice se una spesa sia giusta o sbagliata.",
    "Non dice quale franco abbia pagato quale servizio: mostra proporzioni dei conti 2025.",
    "Riguarda solo l'imposta comunale: l'imposta cantonale, quella federale, la tassa di culto e i contributi sociali finanziano altro.",
    "Usa i conti 2025 (consuntivo). Una fattura 2026 (moltiplicatore 80%) è divisa con le stesse proporzioni, perché i conti 2026 non esistono ancora."
  ],
  disclaimer: "È una stima, non una tassazione. Non sostituisce la notifica d'imposta né una consulenza fiscale.",
  multiplierNote: (m) => `Moltiplicatore ${m.year}: ${m.pf}% per le persone fisiche, ${m.pg}% per le giuridiche. Nel ${m.next.year}: ${m.next.pf}% e ${m.next.pg}%.`,
  sourcesT: "Fonti",
  version: (v) => `Dati: conti 2025, versione ${v}`,
  seeLine: "Vedi la voce",
  share_: {
    copy: "Copia il link",
    copied: "Link copiato",
    withAmount: "Includi il mio importo nel link",
    warn: "Chi apre il link vedrà questa cifra.",
    plain: "Il link non contiene il vostro importo."
  },
  est: {
    title: "Stima dall'imponibile (sperimentale)",
    warn: "È una stima grezza. Applica le aliquote cantonali 2025 al reddito e alla sostanza imponibili, quelli della notifica di tassazione, non lo stipendio. Non tiene conto del freno fiscale, dell'imposta personale né di quella immobiliare comunale. Per una cifra esatta usate il calcolatore del Cantone.",
    income: "Reddito imponibile (CHF)",
    wealth: "Sostanza imponibile (CHF)",
    category: "Situazione",
    cats: { A: "Persona sola, senza persone a carico", B: "Coniugi, oppure con figli o persone a carico" },
    result: (base, mult, muni) => `Imposta cantonale base stimata: CHF ${base}. × ${mult}% = imposta comunale stimata: CHF ${muni}.`,
    useIt: "Usa questa cifra",
    official: "Calcolatore ufficiale del Cantone ↗",
    officialUrl: "https://www4.ti.ch/dfe/dc/sportello/calcolatori-dimposta/"
  }
}
```

## English: `T.en.tax`

```js
tax: {
  tab: "Taxes",
  title: "My taxes",
  eyebrow: "Municipal tax · 2025 accounts",
  lede: "How much municipal tax did you pay in Lugano? Enter it and see how it splits across the City's services, based on the 2025 accounts.",
  privacy: "The calculation runs in your browser. No amount is sent, saved or recorded.",
  modes: { bill: "I have my tax bill", estimate: "Estimate it for me (experimental)" },
  amountLabel: "Municipal tax paid (CHF)",
  amountHelp: "You find it in the municipal tax calculation the City sends you: it shows the cantonal base tax, the multiplier and the municipal tax. Not the cantonal or federal tax.",
  amountPlaceholder: "for example 4,200",
  presets: [1000, 2500, 5000, 10000],
  clear: "Clear",
  echo: (v) => `Read as CHF ${v}`,
  errors: {
    empty: "Enter an amount in francs.",
    invalid: (raw) => `I can't read “${raw}”. Try 4,200 or 4200.50.`,
    negative: "The amount cannot be negative.",
    toolarge: "The amount is too large: the maximum is CHF 1,000,000,000.",
    zero: "With CHF 0 there is nothing to split.",
    big: "Very large amount: check that you entered francs, not centimes."
  },
  lede2: (amt, a, b) => `Of your CHF ${amt} of municipal tax, CHF ${a.v} corresponds to “${a.n}” and CHF ${b.v} to “${b.n}”.`,
  live: (amt, k, top) => `Updated: CHF ${amt} split across ${k} lines. Largest: ${top.n}, CHF ${top.v}.`,
  levels: { functions: "By function", lines: "By line" },
  bases: { net: "Net cost (recommended)", gross: "Gross spending (as in “Your franc”)" },
  basisHelp: {
    net: "Each line weighs what it costs the City after its own revenue (user fees, canton refunds, grants).",
    gross: "Each line weighs what it spends, ignoring its own revenue. This is the method of “Your franc”."
  },
  cols: { name: "Line", share: "Share", chf: "CHF", more: "The line" },
  share: (p) => `${p}%`,
  mandatedTag: "cantonal / consortium",
  mandated: (chf, p) => `CHF ${chf} (${p}%) corresponds to lines whose amount is set or calculated by the Canton or by a consortium of municipalities, not by the Municipio alone.`,
  mandatedNone: "A line without the tag is not necessarily a choice of the Municipio: the City does not publish the legal basis of each expense.",
  offsets: "Lines that earn more than they cost (for example electricity and interest income) get no share. Other income not tied to a service, such as withholding taxes and tax windfalls, is not assigned to any line either: it lowers everyone's share by the same proportion.",
  noShare: "This line earns more than it costs: it gets no share.",
  sheetLine: (amt, chf, p) => `Of your CHF ${amt}, about CHF ${chf} (${p}%) corresponds to this line.`,
  howT: "How it is calculated",
  howText: (m) => `Municipal tax is the cantonal base tax times the municipality's multiplier: in ${m.year} it is ${m.pf}% for individuals (${m.pg}% for companies). It goes into the City's single pot: the accounts do not say which franc paid for which service. So the tool shows a proportion: for each line it takes the cost minus the line's own revenue and divides it by the sum of those net costs. Example: ${m.ex.n} costs CHF ${m.ex.c} million and earns ${m.ex.r}: net cost ${m.ex.net} million out of ${m.pool}, i.e. ${m.ex.p}%. CHF ${m.ex.amt} × ${m.ex.p}% = CHF ${m.ex.chf}.`,
  limitsT: "What this tool does not say",
  limits: [
    "It does not say whether a given expense is right or wrong.",
    "It does not say which franc paid for which service: it shows proportions of the 2025 accounts.",
    "It covers municipal tax only: cantonal tax, federal tax, church tax and social contributions fund other things.",
    "It uses the 2025 accounts. A 2026 bill (multiplier 80%) is split with the same proportions, because the 2026 accounts do not exist yet."
  ],
  disclaimer: "This is an estimate, not a tax assessment. It does not replace your tax notice or tax advice.",
  multiplierNote: (m) => `Multiplier ${m.year}: ${m.pf}% for individuals, ${m.pg}% for companies. In ${m.next.year}: ${m.next.pf}% and ${m.next.pg}%.`,
  sourcesT: "Sources",
  version: (v) => `Data: 2025 accounts, version ${v}`,
  seeLine: "See the line",
  share_: {
    copy: "Copy link",
    copied: "Link copied",
    withAmount: "Include my amount in the link",
    warn: "Anyone who opens the link will see this figure.",
    plain: "The link does not contain your amount."
  },
  est: {
    title: "Estimate from taxable amounts (experimental)",
    warn: "This is a rough estimate. It applies the 2025 cantonal rates to taxable income and taxable wealth, the figures on your assessment notice, not your salary. It ignores the tax brake, the personal tax and the municipal property tax. For an exact figure use the Canton's calculator.",
    income: "Taxable income (CHF)",
    wealth: "Taxable wealth (CHF)",
    category: "Situation",
    cats: { A: "Single person, no dependants", B: "Married couple, or with children or dependants" },
    result: (base, mult, muni) => `Estimated cantonal base tax: CHF ${base}. × ${mult}% = estimated municipal tax: CHF ${muni}.`,
    useIt: "Use this figure",
    official: "The Canton's official calculator ↗",
    officialUrl: "https://www4.ti.ch/dfe/dc/sportello/calcolatori-dimposta/"
  }
}
```

(`share_` is deliberately not called `share` to avoid colliding with the `share(p)` function above; rename as you like, but keep the two distinct.)

## Where each string appears

| string | where |
|---|---|
| `tab`, `title`, `eyebrow`, `lede`, `privacy` | top of the screen; `privacy` sits directly under the input, never in a tooltip |
| `amountLabel`, `amountHelp`, `amountPlaceholder`, `presets`, `clear`, `echo` | the input block; `echo` is the live "Letto come CHF 4'200.00" line (it makes the 1.234 = 1'234 reading visible) |
| `errors.*` | `role="alert"` under the input; the input gets `aria-invalid="true"` and `aria-describedby` |
| `lede2`, `live` | `lede2` is the visible sentence; `live` goes in a visually hidden `aria-live="polite"` region |
| `levels`, `bases`, `basisHelp` | two small segmented controls (same `.seg` pattern as the view switch) |
| `cols`, `share`, `mandatedTag`, `seeLine` | result rows; `seeLine` links to `#settore/<code>` |
| `mandated`, `mandatedNone`, `offsets` | notes under the result, shown once, not per row |
| `sheetLine`, `noShare` | the line sheet (`openSheet`), only when an amount is set |
| `howT`, `howText`, `limitsT`, `limits`, `disclaimer`, `multiplierNote`, `sourcesT`, `version` | a `<details>` ("Come è calcolato") under the result; `disclaimer` is also visible above the result |
| `share_.*` | the share row: button, checkbox (off by default), warning |
| `est.*` | only if the estimator ships (BUILD step 13) |

## Honesty checks (do not soften these)

* "Estimate, not a tax assessment" is visible *above* the result, not only in the details.
* The tool never says "your money paid for X". It says "corresponds to".
* The multiplier sentence always names the year and both the PF and PG values.
* `mandated` always appears when any mandated line has a share (it is 35.3% of the pool for 2025).
* The 2026 note is shown because the multiplier is 80% for 2026 (DC table; City press release 23.10.2025).
