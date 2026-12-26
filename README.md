# Stato finanziario di Lugano

[![verify](https://github.com/nslotus/stato-finanziario-di-lugano/actions/workflows/verify.yml/badge.svg)](https://github.com/nslotus/stato-finanziario-di-lugano/actions/workflows/verify.yml)

**The financial state of the City of Lugano: its 2025 spending against its budget, line by line, with every figure traced to the document it comes from. The page is called *Lugano: spesa 2025 rispetto al preventivo* (in English, *Lugano: 2025 spending against budget*); its sky view, *Cielo del preventivo*, is the explore mode.**

> **Italiano:** [`LEGGIMI.md`](LEGGIMI.md). The full method in Italian is [`METODO.md`](METODO.md).

Each of the City's 72 spending lines of 2025 is a star in a planetarium sky. The horizon is the budget: lines that spent
more than planned rise above it, lines that spent less sink below it, and the brighter the star, the more the line spent.
Open a sector to see what it is made of, the City's own explanations, and figures on schools, safety, transport, the
economy, debt and more, each with its source. An overview brings together revenue, the debt to 2033, the bonds, staff and
the datasets that are not published. In Italian and English.

The page opens on plain charts: what the City spent against the approved budget, the sectors as tiles sized by what they
spent, each sector as a list of its lines' gaps around the budget, a card for each line with its pages, sources and, for
large gaps, the City's reason, "Ripartizione di un importo" (how an amount splits in the proportions of 2025 spending) and a
searchable table. A first visit is offered a three-step tour, which moves only when the visitor clicks. On a computer
the sky is the explore mode, one click away ("✦ Esplora il cielo"); the browser remembers it if the visitor chooses it.
Same data, same addresses: a link shared from a phone opens the same line on a computer.

**View it:** https://nslotus.github.io/stato-finanziario-di-lugano/ · locally: `npm ci && npm run serve`

> Independent project. It is not produced, reviewed or endorsed by the City of Lugano or the Canton of Ticino. The figures
> come from their public documents, archived here unchanged. Check the original before relying on a number, and please
> report anything wrong in an issue.

## How you can trust a number

1. **Every document is archived** in [`sources/`](sources/) exactly as downloaded, with its SHA-256 fingerprint and
   original link ([`SOURCES.md`](SOURCES.md)).
2. **Every figure cites its document and location**: sheet, row and column, or page and printed words
   ([`FIGURES.md`](FIGURES.md)).
3. **No number is typed by hand.** Code reads each value from the archived document; the page only displays the result.
4. **Checks stop the build** when parts do not add up to printed totals, when two sources disagree, or when a document
   does not say what is expected ([`METHOD.md`](METHOD.md#6-checks)).
5. **Anyone can rerun everything**, offline and without any key: `npm run verify` rebuilds all the data from the archived
   documents, confirms the files are byte-identical, recomputes every sum and rank, and compares every figure, every line
   of the 2025 table and every department and cost centre with its printed page, reading the PDFs a second time with an
   independent reader. `npm run verify:selftest` plants known errors and confirms the checks catch them. GitHub Actions
   runs both on every change.

## Repository

| Path | What it is |
|---|---|
| [`docs/`](docs/) | The page (served by GitHub Pages). `data/data.js` and `data/data-more.js` are generated; `data/agent/` and `llms.txt` expose the agent-ready JSON catalog, schema and data gaps; `assets/app.js` (the sky) and `assets/phone.js` (phones, tiles) contain no numbers |
| [`sources/`](sources/) | The archived documents and [`MANIFEST.json`](sources/MANIFEST.json) |
| [`src/`](src/) | The readers (`adapters/`), one module per sector, the builders (`build.ts`, `personale.ts`, `site.ts`, `docs.ts`) and `verify.ts` |
| [`catalog/`](catalog/) | The figures read from the sources: the machine-readable data of this project |
| [`tools/`](tools/) | Utility scripts: tax builder/checker, `export-agent-data.mjs` (generates `docs/data/agent/` and `docs/llms.txt`) and `explore.mjs` (zero-dependency CLI explorer for humans and agents) |
| [`translations/`](translations/) | English names of the accounts' lines and departments, and the Italian version of each source note (both unofficial) |
| [`method/`](method/) | The source map of each sector: what was looked for, found, read and rejected |
| [`METHOD.md`](METHOD.md) | How numbers are read, defined, calculated and checked ([`METODO.md`](METODO.md) in Italian) |
| [`PROVENANCE.md`](PROVENANCE.md) | Where the code and data come from, and what changed |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How the repository fits together, what each script does, and how to change it |

## Two languages, updated together

The documents exist in English and in Italian and **must be updated together, in the same change**:

| English | Italian | How they stay in step |
|---|---|---|
| [`README.md`](README.md) | [`LEGGIMI.md`](LEGGIMI.md) | by hand; `npm run verify` (check 12) fails if their sections or numbers differ |
| [`METHOD.md`](METHOD.md) | [`METODO.md`](METODO.md) | by hand; the same check |
| [`SOURCES.md`](SOURCES.md) | [`FONTI.md`](FONTI.md) | both generated by `npm run docs` |
| [`FIGURES.md`](FIGURES.md) | [`CIFRE.md`](CIFRE.md) | both generated by `npm run docs` |

The page itself is in both languages; the Italian source notes are in
[`translations/sources-it.json`](translations/sources-it.json) (check 9). [`CHANGELOG.md`](CHANGELOG.md),
[`PROVENANCE.md`](PROVENANCE.md), [`CONTRIBUTING.md`](CONTRIBUTING.md), [`SECURITY.md`](SECURITY.md), `CLAUDE.md`, the source maps in
[`method/`](method/) and the code's comments are in English only.

## Commands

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

## For AI agents & builders

- **Agent index:** [`docs/llms.txt`](docs/llms.txt) · **Programs & data gaps UI:** [`docs/programs.html`](docs/programs.html) · **Budget calendar (.ics):** [`docs/calendar.ics`](docs/calendar.ics)
- **JSON feeds:** [`catalog.json`](docs/data/agent/catalog.json), [`gaps.json`](docs/data/agent/gaps.json), [`programs.json`](docs/data/agent/programs.json), [`calendar.json`](docs/data/agent/calendar.json), [`schema.json`](docs/data/agent/schema.json)
- **Local tools (zero dependencies, read-only):** `npm run explore -- summary --json`, `npm run diff -- docs/data/agent/catalog.json <new.json>`, `npm run mcp` (stdio MCP server with 7 tools)

## Licences

- **Code**: [MIT](LICENSE).
- **Data and texts** written for this project (`catalog/`, `docs/data/`, `translations/`, the documentation and the
  page's texts): [CC BY 4.0](LICENSE-DATA.md). Credit: *nslotus, Stato finanziario di Lugano*, and the original publishers.
- **Archived documents** in `sources/` remain under the terms of their publishers ([`sources/README.md`](sources/README.md)).
- **Fonts**: SIL Open Font License ([`docs/assets/fonts/`](docs/assets/fonts/)).

Made by [nslotus](https://github.com/nslotus). Corrections and questions: open an issue. Security: [`SECURITY.md`](SECURITY.md).
