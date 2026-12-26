# Stato finanziario di Lugano

[![verify](https://github.com/nslotus/stato-finanziario-di-lugano/actions/workflows/verify.yml/badge.svg)](https://github.com/nslotus/stato-finanziario-di-lugano/actions/workflows/verify.yml)

**Lo stato delle finanze della Città di Lugano: la spesa 2025 rispetto al preventivo, voce per voce, con ogni cifra ricondotta al documento da cui viene. La pagina si chiama *Lugano: spesa 2025 rispetto al preventivo* (in inglese, *Lugano: 2025 spending against budget*); la sua vista a cielo, *Cielo del preventivo*, è la modalità per esplorare.**

> Versione italiana di [`README.md`](README.md). Il metodo completo in italiano è in [`METODO.md`](METODO.md).

Ognuna delle 72 voci di spesa 2025 della Città è una stella in un cielo da planetario. L'orizzonte è il preventivo: le voci
che hanno speso più del previsto salgono sopra, quelle che hanno speso meno scendono sotto, e più la stella è luminosa, più
la voce ha speso. Aprendo un settore si vede di che cosa è fatto, le spiegazioni della Città stessa e cifre su scuole,
sicurezza, trasporti, economia, debito e altro, ciascuna con la sua fonte. Un quadro d'insieme riunisce le entrate, il
debito fino al 2033, le obbligazioni, il personale e i dati che non sono pubblicati. In italiano e in inglese.

La pagina si apre su grafici semplici: quanto ha speso la Città rispetto al preventivo approvato, i settori come riquadri
grandi quanto la loro spesa, ogni settore come elenco degli scarti delle sue voci rispetto al preventivo, una scheda per
ogni voce con le sue pagine, le sue fonti e, per gli scarti grandi, la ragione data dalla Città, «Ripartizione di un importo» (come un
importo si ripartisce nelle proporzioni della spesa 2025) e una tabella con ricerca. A una prima visita si propone un giro
in tre passi, che avanza solo quando il visitatore clicca. Su un computer il cielo è la modalità per esplorare, a un clic
(«✦ Esplora il cielo»); il browser lo ricorda se il visitatore lo sceglie. Stessi dati, stessi indirizzi: un collegamento
condiviso da un telefono apre la stessa voce su un computer.

**Vederla:** https://nslotus.github.io/stato-finanziario-di-lugano/ · in locale: `npm ci && npm run serve`

> Progetto indipendente. Non è prodotto, rivisto né approvato dalla Città di Lugano o dal Cantone Ticino. Le cifre vengono
> dai loro documenti pubblici, archiviati qui senza modifiche. Controllate l'originale prima di basarvi su una cifra, e
> segnalate ogni errore aprendo una issue.

## Come fidarsi di una cifra

1. **Ogni documento è archiviato** in [`sources/`](sources/) esattamente come è stato scaricato, con la sua impronta SHA-256
   e il collegamento originale ([`FONTI.md`](FONTI.md)).
2. **Ogni cifra cita il suo documento e la posizione**: foglio, riga e colonna, oppure pagina e parole stampate
   ([`CIFRE.md`](CIFRE.md)).
3. **Nessuna cifra è battuta a mano.** Il codice legge ogni valore dal documento archiviato; la pagina mostra soltanto il
   risultato.
4. **I controlli fermano la ricostruzione** quando le parti non sommano ai totali stampati, quando due fonti non concordano o
   quando un documento non dice ciò che ci si aspetta ([`METODO.md`](METODO.md#6-controlli)).
5. **Chiunque può rifare tutto**, senza connessione e senza alcuna chiave: `npm run verify` ricostruisce tutti i dati dai
   documenti archiviati, conferma che i file sono identici byte per byte, ricalcola ogni somma e ogni rango, e confronta
   ogni cifra, ogni voce della tabella 2025 e ogni dicastero e centro di responsabilità con la sua pagina stampata,
   rileggendo i PDF una seconda volta con un lettore indipendente. `npm run verify:selftest` inserisce errori noti e
   conferma che i controlli li trovano. GitHub Actions esegue entrambi a ogni modifica.

## Repository

| Percorso | Che cos'è |
|---|---|
| [`docs/`](docs/) | La pagina (pubblicata da GitHub Pages). `data/data.js` e `data/data-more.js` sono generati; `data/agent/` e `llms.txt` espongono il catalogo JSON, lo schema e le lacune per agenti; `assets/app.js` (il cielo) e `assets/phone.js` (telefoni, riquadri) non contengono cifre |
| [`sources/`](sources/) | I documenti archiviati e [`MANIFEST.json`](sources/MANIFEST.json) |
| [`src/`](src/) | I lettori (`adapters/`), un modulo per settore, i costruttori (`build.ts`, `personale.ts`, `site.ts`, `docs.ts`) e `verify.ts` |
| [`catalog/`](catalog/) | Le cifre lette dalle fonti: i dati leggibili da una macchina di questo progetto |
| [`tools/`](tools/) | Script di utilità: calcolatore/verifica imposte, `export-agent-data.mjs` (genera `docs/data/agent/` e `docs/llms.txt`) ed `explore.mjs` (CLI senza dipendenze per persone e agenti) |
| [`translations/`](translations/) | I nomi inglesi delle voci e dei dicasteri, e la versione italiana di ogni indicazione di fonte (entrambi non ufficiali) |
| [`method/`](method/) | La mappa delle fonti di ogni settore: che cosa è stato cercato, trovato, letto e scartato (in inglese) |
| [`METODO.md`](METODO.md) | Come le cifre vengono lette, definite, calcolate e controllate ([`METHOD.md`](METHOD.md) in inglese) |
| [`PROVENANCE.md`](PROVENANCE.md) | Da dove vengono il codice e i dati, e che cosa è cambiato (in inglese) |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Come si compone il repository, che cosa fa ogni script e come modificarlo (in inglese) |

## Due lingue, aggiornate insieme

I documenti esistono in inglese e in italiano e **vanno aggiornati insieme, nella stessa modifica**:

| Inglese | Italiano | Come restano allineati |
|---|---|---|
| [`README.md`](README.md) | [`LEGGIMI.md`](LEGGIMI.md) | a mano; `npm run verify` (controllo 12) fallisce se le sezioni o le cifre non coincidono |
| [`METHOD.md`](METHOD.md) | [`METODO.md`](METODO.md) | a mano; stesso controllo |
| [`SOURCES.md`](SOURCES.md) | [`FONTI.md`](FONTI.md) | generati entrambi da `npm run docs` |
| [`FIGURES.md`](FIGURES.md) | [`CIFRE.md`](CIFRE.md) | generati entrambi da `npm run docs` |

La pagina stessa è in entrambe le lingue; le indicazioni delle fonti in italiano sono in
[`translations/sources-it.json`](translations/sources-it.json) (controllo 9). [`CHANGELOG.md`](CHANGELOG.md),
[`PROVENANCE.md`](PROVENANCE.md), [`CONTRIBUTING.md`](CONTRIBUTING.md), [`SECURITY.md`](SECURITY.md), `CLAUDE.md`, le mappe delle fonti in
[`method/`](method/) e i commenti del codice sono solo in inglese.

## Comandi

```
npm ci                 # install the locked dependencies (Node.js 26.15.0, see .nvmrc; CI uses the same)
python -m pip install --require-hashes --only-binary=:all: -r requirements-verify.txt   # pypdf, for check 15
npm run typecheck      # type-check the build code in src/
npm test               # unit tests of the tax calculator and of the page's CSP rules
npm run verify         # every check, including a full rebuild from the archived sources
npm run verify:quick   # every check except the rebuild
npm run verify:selftest  # plants known errors and requires the checks to catch them
npm run all            # rebuild: build → staff → site → docs
npm run agent:export   # generate docs/data/agent/ (catalog, gaps, schema) and docs/llms.txt
npm run explore -- summary   # query 2025 lines, contracts, investments and gaps (--json for agents)
npm run serve          # view the page at http://127.0.0.1:8080/
```

## Per agenti AI e sviluppatori

- **Indice per agenti:** [`docs/llms.txt`](docs/llms.txt) · **Pagina programmi e lacune:** [`docs/programs.html`](docs/programs.html) · **Calendario (.ics):** [`docs/calendar.ics`](docs/calendar.ics)
- **Feed JSON:** [`catalog.json`](docs/data/agent/catalog.json), [`gaps.json`](docs/data/agent/gaps.json), [`programs.json`](docs/data/agent/programs.json), [`calendar.json`](docs/data/agent/calendar.json), [`schema.json`](docs/data/agent/schema.json)
- **Strumenti locali (zero dipendenze, sola lettura):** `npm run explore -- summary --json`, `npm run diff -- docs/data/agent/catalog.json <new.json>`, `npm run mcp` (server MCP stdio con 7 strumenti)

(Installare le dipendenze fissate con Node.js 26.15.0; installare pypdf per il controllo 15; verificare i tipi del codice in
`src/`; i test del calcolatore delle imposte e delle regole CSP della pagina; tutti i controlli con la
ricostruzione completa; tutti tranne la ricostruzione; il test dei controlli; ricostruire tutto; vedere la pagina in locale.)

## Licenze

- **Codice**: [MIT](LICENSE).
- **Dati e testi** scritti per questo progetto (`catalog/`, `docs/data/`, `translations/`, la documentazione e i testi della
  pagina): [CC BY 4.0](LICENSE-DATA.md). Citazione: *nslotus, Stato finanziario di Lugano*, e gli editori originali.
- **Documenti archiviati** in `sources/`: restano soggetti alle condizioni dei loro editori ([`sources/README.md`](sources/README.md)).
- **Caratteri tipografici**: SIL Open Font License ([`docs/assets/fonts/`](docs/assets/fonts/)).

Realizzato da [nslotus](https://github.com/nslotus). Correzioni e domande: aprite una issue. Sicurezza: [`SECURITY.md`](SECURITY.md).
