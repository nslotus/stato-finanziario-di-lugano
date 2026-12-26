# Contributing

How the repository fits together and how to change it without breaking the checks. What the project is, and why a
number can be trusted, is in [`README.md`](README.md); how numbers are read and checked is in [`METHOD.md`](METHOD.md).

## Set up

```
npm ci                 # Node.js 24 or newer; CI uses the version in .nvmrc
python -m pip install --require-hashes --only-binary=:all: -r requirements-verify.txt   # pypdf, for check 15
npm run serve          # http://127.0.0.1:8080/
```

No keys and no network are needed after installing: everything is rebuilt from the documents archived in `sources/`.

## How data flows

```
data/raw/ (optional, gitignored)  ─┐
sources/ (archived, SHA-256)  ─────┴─► src/adapters/*  ─► npm run build ─► catalog/stars.json, sources/MANIFEST.json
                                                          npm run staff ─► catalog/personale.json
catalog/*.json ─────────────────────────────────────────► npm run site  ─► docs/data/data.js, docs/data/data-more.js
docs/data/data.js ──────────────────────────────────────► npm run tax   ─► docs/data/tax.js
sources/MANIFEST.json + docs/data ──────────────────────► npm run docs  ─► SOURCES.md, FIGURES.md, FONTI.md, CIFRE.md
```

- An adapter reads one document by sheet, row and column, or by page and printed words, and stops the build when a
  sum, a label or a printed total is not what it expects. One module per sector (`src/istruzione.ts`, `src/trasporti.ts`, …)
  turns what the adapters read into catalogue entries.
- Every file in `docs/data/` and the four generated documents are build outputs. **Never edit them by hand**: CI rebuilds
  them and fails if the committed files differ (`git diff --exit-code`).
- `docs/` is the published site (GitHub Pages serves it as is). Its code is plain JavaScript with no build step and no
  dependencies; `CLAUDE.md` describes its architecture and conventions.

## Scripts

| Command | What it does |
|---|---|
| `npm run build` | Reads the sources, writes `catalog/stars.json`, archives each source in `sources/` and updates `MANIFEST.json` |
| `npm run staff` | City staff by department and cost centre → `catalog/personale.json` |
| `npm run site` | The page's data → `docs/data/data.js`, `docs/data/data-more.js` |
| `npm run tax` | Shares for "Le mie imposte" → `docs/data/tax.js`, then checks its invariants |
| `npm run agent:export` | Agent-ready static data contract → `docs/data/agent/{catalog,gaps,schema}.json` and `docs/llms.txt` |
| `npm run explore` | Zero-dependency CLI explorer over `catalog/*.json`, `tax.json` and data gaps (`--json` for agents) |
| `npm run docs` | `SOURCES.md`, `FIGURES.md` and their Italian versions |
| `npm run all` | `build` → `staff` → `site` → `docs` |
| `npm run typecheck` | `tsc --noEmit` over `src/` |
| `npm test` | Unit tests (`node:test`) for the tax calculator (`docs/assets/tax-calc.js`) and the page's CSP rules (`tests/csp.test.mjs`) |
| `npm run verify` | The 17 checks, including a byte-identical rebuild from `sources/` ([`METHOD.md`](METHOD.md#6-checks)) |
| `npm run verify:quick` | The same without the rebuild, for iterating |
| `npm run verify:selftest` | Plants known errors and requires the checks to catch each one |
| `npm run verify:online` | Downloads every source again and compares it with the archive (network; not run in CI) |

CI (`.github/workflows/verify.yml`) runs `typecheck`, `test`, `verify` and `verify:selftest` on every push and pull
request, then fails if the build changed any committed file.

## Common changes

**Fix or restyle the page.** Edit `docs/assets/` (`app.js`, `phone.js`, `style.css`). Keep within the CSP in
`docs/index.html` (no inline scripts, no network, no external fonts), add every string in both `T.it` and `T.en`, and
never type a figure into the code. Check in a browser at 320 px width and at 200% zoom.

**Add or replace a source document.** Put the file in `data/raw/` (or directly in `sources/`), read it in an adapter,
give each figure its location, and run `npm run all`: the build archives the file and writes its URL, publisher,
retrieval time and SHA-256 to `sources/MANIFEST.json`. Add its Italian note to `translations/sources-it.json` (check 9)
and describe what was found and rejected in the sector's note in `method/`. Archived files are never edited afterwards;
a newer version of a document is a new file.

**Load a new year's accounts.** Archive the new documents as above, update the adapters that read them (page numbers and
row labels change), run `npm run all` and `npm run tax`, and read the failures: each one names the figure and the page.
Update `README.md` and `LEGGIMI.md` (and `METHOD.md` and `METODO.md`) together; check 12 compares them.

**Change the method.** Write it in `METHOD.md` and `METODO.md` in the same commit, and add a check to `src/verify.ts`
with a planted error in `src/selftest.ts` that proves the check fires.

## Before you commit

```
npm run typecheck && npm test && npm run verify
```

One concern per commit. Commit messages follow `type(scope): summary` (`fix`, `feat`, `copy`, `chore`, `docs`, `ci`,
`data`, `verify`, `refactor`, `security`). Security reports go through [`SECURITY.md`](SECURITY.md); errors in figures go in a public issue.
