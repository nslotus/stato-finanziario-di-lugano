# QA: Le mie imposte (run before you push)

From the checklist at the end of `BUILD.md`, updated for what was built: the share link is the step 10 design (a button, `#imposte/<whole francs>[/lordo]`, the address cleared after reading), and the step 11 cases that need a browser are listed under **Edge cases**. The cases that need no browser are tests: `node --test tests\tax-calc.test.mjs`.

This file lives in `spec/`, not `docs/`: GitHub Pages publishes `docs/`, and a QA list has no business on the site.

Serve the site with `npm run serve` and open http://127.0.0.1:8080/. Kaspersky's web scanning, if it is on, adds its own CSP errors to the Console; turn off "Inocula script nel traffico Web" (Impostazioni → Impostazioni di rete) before checking the Console.

**Numbers**
- [ ] CHF 4'000, lines, net: 412 → 410, 930 → 329, 990 → 271, 022 → 266, 512 → 263, 111 → 188, 212 → 173; the rows sum to 4'000; "CHF 1'413 (35%)" in the mandated note.
- [ ] Functions level, net, CHF 1'000: Salute 163, Socialità 142, Finanze 150, Scuole 124, Cultura e sport 117, Amministrazione 94, Trasporti 85, Sicurezza 71, Ambiente 44, Economia 10; sum 1'000.
- [ ] Switch to gross: Salute 128, Finanze 156, Trasporti 121; sums to 1'000.
- [ ] `npm run tax` prints `OK 72 lines, 10 functions`; `node --test tests\tax-calc.test.mjs` is green; `npm run verify` passes.
- [ ] Every "Vedi la voce" opens the right card (`#settore/412`, `#settore/4`), and Back returns to the filled Imposte screen, by function and by line.
- [ ] With an amount entered, a line's card says "Dei vostri CHF …, circa CHF … (…%) corrispondono a questa voce"; on the net basis line 910 says it gets no share; with no amount, no sentence.

**Privacy / CSP**
- [ ] DevTools Console: no CSP violations, no errors, in IT and EN, on phone width and wide.
- [ ] Network tab: typing triggers **no** requests; `data/tax.js` is requested once, only after opening the Imposte tab.
- [ ] Go offline after load (DevTools → Network → Offline): the calculator still works.
- [ ] The address bar does not change while typing; Application → Local Storage / Cookies hold nothing from this screen.
- [ ] "Condividi il calcolo" appears only for an amount that rounds to 1–10'000'000 francs (not for 0.05, 0.49, 20'000'000, an empty field or an error); the note under it says the link contains the amount.
- [ ] It copies `…/#imposte/<whole francs>` (4'200.50 → `…/#imposte/4201`), plus `/lordo` on the gross basis, and the screen reader hears "Link copiato negli appunti". If the clipboard is refused, the link appears selected in a read-only field.
- [ ] Opening `…/#imposte/4200` (or `…/#imposte/4200/lordo`) fills 4200 (and the gross basis), and the address then shows plain `#imposte`; Back and Forward never bring the amount back into the address.
- [ ] `…/#imposte/abc`, `/0`, `/-5`, `/1e9`, `/4200.5`, `/10000001`, `/04200`, `/4200/xyz` open plain Imposte with an empty field, and the address shows `#imposte`.

**Behaviour**
- [ ] `/#imposte` opens the screen from a cold load on phone width, wide tiles, and after choosing the sky; Back/Forward behave.
- [ ] "Esplora il cielo" from Imposte shows the sky and it stays (the address loses `#imposte`).
- [ ] Language switch keeps amount, level and basis; every string exists in both languages.
- [ ] Reload: the amount is gone (nothing persisted), the screen is empty and sane.
- [ ] The disclaimer is visible above the result; the sources block under the result names the accounts year, data version, basis and multiplier (2025: 77% / 82%), links the City's two documents, and ends with the disclaimer.
- [x] "Il tuo franco" and "Le mie imposte" link to each other and explain why their numbers differ (gross by function vs net by line).
- [ ] Print (Ctrl+P) with 4200, in all four views: no tabs, buttons, field or share button; black on white; the table header repeats on each page; no row split across pages; nothing printed over anything else; "Come è calcolato" printed open; the sources block once.

**Accessibility**
- [ ] Keyboard only: Tab goes field → Cancella (when shown) → presets → level → basis → each "Vedi la voce" → the two City documents in the sources block → "Condividi il calcolo" → «Il tuo franco» → "Come è calcolato"; no trap; visible amber focus ring; Enter and Escape in the field do nothing.
- [ ] NVDA (Windows) or VoiceOver: label, help and error are read; the result is announced once after a pause; the table is read row by row; the toggle groups are named "Ripartizione" and "Metodo di calcolo".
- [ ] 200% zoom and 320 px width: no horizontal scroll, nothing clipped, five tabs on one row.
- [ ] `prefers-reduced-motion`: no animation.

**Edge cases** (step 11; the parsing and the sums are also tests)
- [ ] Empty, and `   ` (spaces): the hint "Inserite un importo in franchi.", not an alert; no rows; no share button.
- [ ] `0` and `0.00`: "Con CHF 0 non c'è nulla da ripartire." as an alert, the field marked invalid, no rows.
- [ ] `0.05`: rows in centimes that add up to CHF 0.05; no share button.
- [ ] `99.99`: rows in centimes, adding up to 99.99. `100`: rows in whole francs, adding up to 100.
- [ ] `1'234.50`, `1’234.50`, `1 234,50`, `1.234,50`, `1,234.50`: the echo says "Letto come CHF 1'234.50"; the rows are in whole francs and add up to 1'235; the lede says "Dei vostri **circa** CHF 1'235" ("Of your municipal tax of about CHF 1'235"). From CHF 100 the rows are whole francs and add up to the rounded amount: this is by design, so the echo shows the cents and the lede says "circa".
- [ ] `1.234`: read as 1'234; the echo shows "Letto come CHF 1'234.00", and the lede has no "circa".
- [ ] `CHF 4200` and `4200 CHF`: read as 4'200.
- [ ] `−5` (U+2212) and `-5`: "L'importo non può essere negativo." as an alert.
- [ ] `abc`, `1e9`, `NaN`, `Infinity`, `4200.555`: "Non riesco a leggere «…»" as an alert, quoting what was typed (so `NaN` and `Infinity` appear only inside the visitor's own quoted text, never as a computed figure).
- [ ] `999'999'999` and `1'000'000'000` (the maximum): accepted, rows add up to the amount; no share button (above 10'000'000); the "Importo molto alto" warning shows.
- [ ] `1'000'000'001`: "L'importo è troppo grande…" as an alert.
- [ ] Paste with line breaks and tabs (`4'200` with a trailing newline, a tab before and after, `4` newline `200`): Chrome turns the line break into a space, and each reads as 4'200.
- [ ] Very fast typing, then the language switch at once: the field keeps the last value, the result is in the new language, and the screen reader hears one announcement, for the final value.
- [ ] Nowhere on the screen, in any of these cases, does "NaN" or "undefined" appear as a figure; the live region never announces an error; `<0.1%` shows for the small lines on the "Per voce" view.
