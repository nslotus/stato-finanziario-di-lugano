// Lugano: spesa 2025 rispetto al preventivo, on a phone, and the "Riquadri" view on a computer. Up to 720px wide (or on a wider
// screen when the reader chooses "Riquadri" instead of the sky) the page is read by scrolling and tapping:
// the sectors as tiles, a sector as its lines' gaps around the budget, a line as a card that slides up from the bottom,
// "Ripartizione di un importo" and a searchable table. It reads the same window.CIELO and uses the page's own wording, cards and
// deep dive (assets/app.js, loaded first), and keeps the same addresses: #settore/2 is a sector, #settore/212 a line,
// #settore/212/scheda its full card, #quadro the overview. A link copied on a phone opens the same thing on a computer.
"use strict";
{
  const mq = matchMedia("(max-width: 720px)");
  const root = document.getElementById("phone"), main = document.getElementById("ph-main");
  const sheet = document.getElementById("ph-sheet"), tabsEl = document.getElementById("ph-tabs");
  const P = () => T[lang].ph;

  // the colour of a gap: grey on budget, warmer below, cooler above, full strength from ±6%
  const MID = [58, 65, 87], OVER = [159, 182, 255], UNDER = [255, 197, 143], FULL = 6;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const gapRgb = (p) => { if (p == null) return MID; const t = Math.max(-1, Math.min(1, p / FULL)); return t >= 0 ? mix(MID, OVER, t) : mix(MID, UNDER, -t); };
  // dark or light text, whichever has more contrast with the tile (WCAG relative luminance)
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const INK = { dark: [4, 6, 13], light: [238, 241, 250] };
  const inkOn = (rgb) => { const L0 = lum(rgb), cr = (c) => { const L1 = lum(c); return (Math.max(L0, L1) + 0.05) / (Math.min(L0, L1) + 0.05); }; return cr(INK.dark) >= cr(INK.light) ? "#04060d" : "#eef1fa"; };
  // each tile's text is fitted to its space: smaller type first, then the name on one shortened line, then without the
  // gap, then the code alone. Words are never split.
  const FIT = ["", "tight", "tight one", "tight one nogap", "code"];
  // a name shortened with "…" is meant to be cut, so it does not count as overflowing
  const overflows = (el) => el.scrollHeight > el.clientHeight + 1 || [...el.children].some((c) => !(c.tagName === "B" && el.classList.contains("one")) && c.scrollWidth > c.clientWidth + 1);
  function fitTiles() {
    for (const el of main.querySelectorAll(".ph-tile:not(.xs)")) {
      el.classList.remove("tight", "one", "nogap", "code");
      for (const step of FIT) { if (step) el.classList.add(...step.split(" ")); if (!overflows(el)) break; if (step) el.classList.remove(...step.split(" ")); }
      if (overflows(el)) el.classList.add("tight", "one", "nogap", "code");
    }
  }

  // ---------- addresses and the Back button ----------
  const here = decodeHash;
  const parse = (r) => { const [k = "", a = "", b = ""] = r.split("/"); return { k, a, deep: b === "scheda" }; };
  const isSky = (k) => k === "settore" || k === "dicastero";
  const depth = (r) => { const { k, a, deep } = parse(r); return !k ? 0 : isSky(k) ? (a.length > 1 ? 2 : 1) + (deep ? 1 : 0) : 1; };
  const kOf = () => (view === "org" ? "dicastero" : "settore");
  const urlOf = (r) => (r ? "#" + r : location.pathname + location.search);
  let stack = [here()];                                  // the history entries this page made, oldest first
  // push: always a new history entry, even at the same depth (a link out of Le mie imposte, so Back returns to the result)
  function go(r, push = false) {
    const cur = stack[stack.length - 1];
    if (r === cur) return render();
    if (stack.length > 1 && stack[stack.length - 2] === r) { history.back(); return; }   // the step back is Back
    if (push || depth(r) > depth(cur)) { stack.push(r); history.pushState({ cielo: 1 }, "", urlOf(r)); }
    else { stack[stack.length - 1] = r; history.replaceState(history.state, "", urlOf(r)); }
    render();
  }
  const back = (fallback) => (stack.length > 1 ? history.back() : go(fallback));
  function route() { const r = here(), i = stack.lastIndexOf(r); if (i >= 0) stack.length = i + 1; else stack.push(r); render(); }
  // the overview and the deep dive belong to app.js; when they open or close, the address follows
  function sync() {
    const r = here(), { k, a, deep } = parse(r);
    let want = r;
    // a full card opened from the overview (a figure's link) comes first: it is where the reader is going
    if (focus) want = `${kOf()}/${focus.s.code}/scheda`;
    else if (!ovEl.hidden) { if (k !== "quadro") want = "quadro"; }
    else if (k === "quadro") want = "";
    else if (deep) { if (stack.length > 1) { history.back(); return; } want = `${k}/${a}`; }   // closing the card returns where it was opened
    if (want !== r) go(want); else title();
  }
  function title() {
    const t = T[lang], { k, a } = parse(here()), s = isSky(k) ? stars.find((x) => x.code === a) : null;
    const name = s ? titleOf(s) : k === "quadro" ? t.ovTitle : k === "tabella" ? t.table : k === "franco" ? P().frTitle : k === "imposte" ? T[lang].tax.title : "";
    document.title = name ? `${name} · ${t.h1}` : t.h1;
  }

  // ---------- drawing ----------
  let drawn = "", drawnTab = "", sheetCode = null, sheetFrom = null, amount = 1000, query = "", sortBy = 0;
  let txRaw = "", txLevel = "functions", txBasis = null, txLiveTimer = 0;
  const scrolls = new Map();
  // a shared link, #imposte/<francs>[/lordo]: read once, then the address goes back to plain #imposte, so the amount stays
  // neither in the address bar nor in the history. Anything that is not such a link falls back to #imposte, unfilled.
  function takeShared() {
    const r = here(); if (!r.startsWith("imposte/")) return;
    const [, a, b, ...rest] = r.split("/"), v = TaxCalc.amountFromFragment(a);
    if (v != null && !rest.length && (b === undefined || b === "lordo")) { txRaw = String(v); txBasis = b === "lordo" ? "gross" : null; drawn = ""; }
    history.replaceState(history.state, "", urlOf("imposte"));
    stack[stack.length - 1] = "imposte";
  }
  function render() {
    if (!shown) return;
    takeShared();
    const wide = !mq.matches;
    const { k, a, deep } = parse(here());
    if (isSky(k)) { const v = k === "dicastero" ? "org" : "fn"; if (view !== v) setView(v); }
    const s = isSky(k) ? stars.find((x) => x.code === a) : null;
    if (k === "quadro") { if (ovEl.hidden) openOverview(a || null); }
    else if (!ovEl.hidden) showOverview(false);
    if (deep && s) { if (!focus) openFocus(s); else if (focus.s !== s) { focus = { s, open: new Set(s.kind === "line" ? [s.code.slice(0, 2)] : []) }; renderFocus(null); } }
    else if (focus) closeFocus();

    const tab = k === "franco" || k === "tabella" || k === "quadro" || k === "imposte" ? k : "settori";
    const line = s?.kind === "line" ? s : null;
    // a line opened from the table keeps the table behind its card
    const behind = line && drawnTab === "tabella" ? "tabella" : tab;
    const key = `${lang}|${view}|${mode}|${wide}|${behind}|${behind === "settori" && s ? s.f.code : ""}`;
    if (tab !== "quadro" && key !== drawn) {
      if (drawn) scrolls.set(drawn, root.scrollTop);
      // on a wide screen the tiles stay on the left and the chosen sector (or all sectors) is listed on the right
      main.innerHTML = behind === "franco" ? franco() : behind === "imposte" ? imposte() : behind === "tabella" ? table()
        : wide ? `<div class="ph-cols">${home(s?.f.code)}${s ? sector(s.f) : sectors()}</div>` : s ? sector(s.f) : home();
      inlineCss(main); wire(behind);
      root.scrollTop = scrolls.get(key) ?? 0;
      drawn = key; drawnTab = behind;
    }
    if (line && !deep) openSheet(line); else closeSheet();
    writeTabs(tab);
    if (pt && !pt.moving && here() !== STEPS[pt.i].r) endPt();             // a move the tour did not make ends it
    document.getElementById("ph-tour").setAttribute("aria-label", P().tour.btn); document.getElementById("ph-tour").title = P().tour.btn;
    document.getElementById("ph-h1").textContent = T[lang].h1;
    document.getElementById("ph-sky").textContent = `✦ ${T[lang].skyExplore}`;
    for (const l of ["it", "en"]) document.getElementById(`ph-${l}`).setAttribute("aria-pressed", String(l === lang));
    title();
  }

  const viewSeg = () => { const t = T[lang]; return `<div class="seg ph-seg" role="group" aria-label="${esc(t.view)}">${["fn", "org"].map((v) => `<button data-view="${v}" aria-pressed="${v === view}">${t.W[v].tab}</button>`).join("")}</div>`; };
  const gapSpan = (b, c) => `<span class="${c >= b ? "ph-up" : "ph-down"}">${sgn(c - b)} ${T[lang].mio} (${sgn(((c - b) / b) * 100)}%)</span>`;

  // squarified treemap (Bruls, Huizing and van Wijk): rows of tiles as close to square as the areas allow
  function squarify(items, w, h) {
    const out = [], total = items.reduce((t, d) => t + d.v, 0); let x = 0, y = 0;
    let rest = items.map((d) => ({ d, a: (d.v * w * h) / total }));
    const worst = (row, side) => { const sum = row.reduce((t, r) => t + r.a, 0), mx = Math.max(...row.map((r) => r.a)), mn = Math.min(...row.map((r) => r.a)); return Math.max((side * side * mx) / (sum * sum), (sum * sum) / (side * side * mn)); };
    while (rest.length) {
      const side = Math.min(w, h); let row = [rest[0]], wr = worst(row, side);
      for (let i = 1; i < rest.length; i++) { const next = [...row, rest[i]], wn = worst(next, side); if (wn > wr) break; row = next; wr = wn; }
      const thick = row.reduce((t, r) => t + r.a, 0) / side; let off = 0;
      for (const r of row) { const len = r.a / thick; out.push(w >= h ? { d: r.d, x, y: y + off, w: thick, h: len } : { d: r.d, x: x + off, y, w: len, h: thick }); off += len; }
      if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
      rest = rest.slice(row.length);
    }
    return out;
  }

  function home(chosen) {
    // the headline compares with the budget the Council approved; by function the City splits only the Municipio's proposal
    const t = T[lang], p = P(), sl = V.slices, c = sl.reduce((s, f) => s + f.c25, 0), b = D.budget25, bFn = sl.reduce((s, f) => s + f.p25, 0);
    const WU = 100, HU = mq.matches ? 120 : 80;          // on a wide screen the map is lower, so it fits beside the list
    // a tile's size in pixels decides how much text it gets: the map's width on a phone, or its column on a wide screen
    const ppu = (mq.matches ? Math.min(innerWidth - 32, 560) : ((Math.min(innerWidth - 56, 1280) - 44) * 1.1) / 2.1) / WU;
    const small = [];                                   // tiles too small for their own label are listed under the map
    const tiles = squarify(sl.filter((f) => f.c25 > 0).sort((x, y) => y.c25 - x.c25).map((f) => ({ v: f.c25, f })), WU, HU).map(({ d: { f }, x, y, w, h }) => {
      const rgb = gapRgb(f.pct), pw = w * ppu, ph = h * ppu, size = pw < 60 || ph < 46 ? "xs" : pw > 122 && ph > 107 ? "lg" : "";
      if (size === "xs") small.push({ f, rgb });
      const label = `${Wd().slice} ${f.code}, ${L(f.name)}: ${n(f.c25)} ${t.mio}, ${sgn(f.pct)}%`;
      return `<button class="ph-tile ${size}${f.code === chosen ? " on" : ""}"${f.code === chosen ? ' aria-current="true"' : ""} data-go="${kOf()}/${f.code}" aria-label="${esc(label)}" data-css="left:${(x / WU) * 100}%;top:${(y / HU) * 100}%;width:${(w / WU) * 100}%;height:${(h / HU) * 100}%;--tf:rgb(${rgb});--tc:${inkOn(rgb)}">
        ${size === "xs" ? (w >= 7 && h >= 7 ? `<b>${f.code}</b>` : "") : `<i class="c">${f.code}</i><b>${esc(L(f.name))}</b><span class="v">${n(f.c25)}</span><span class="g">${sgn(f.pct)}%</span>`}</button>`;
    }).join("");
    return `<section class="ph-screen">
      <p class="eyebrow">${p.eyebrow}</p>
      <div class="ph-big">${n(c)}<small>${p.spent}</small></div>
      <p class="ph-sub">${p.budgetWas(n(b))} · ${gapSpan(b, c)}</p>
      ${Math.abs(bFn - b) > 0.005 ? `<p class="small ph-bfn">${p.byFn(n(bFn))}</p>` : ""}
      ${viewSeg()}
      <div class="ph-tm" data-css="aspect-ratio:${WU} / ${HU}">${tiles}</div>
      ${small.length ? `<div class="ph-small">${small.map(({ f, rgb }) => `<button data-go="${kOf()}/${f.code}"><i data-css="background:rgb(${rgb})"></i>${f.code} ${esc(L(f.name))} <b>${n(f.c25)}</b> <span class="${f.pct >= 0 ? "ph-up" : "ph-down"}">${sgn(f.pct)}%</span></button>`).join("")}</div>` : ""}
      <div class="ph-key" aria-hidden="true"><span class="ph-down">${p.less}</span><i></i><span class="ph-up">${p.more}</span><em>−${FULL}%</em><em>0</em><em>+${FULL}%</em></div>
      <p class="small">${p.tiles}</p>
      <div class="ph-actions" role="navigation" aria-label="${esc(p.openData)}">
        <a class="ph-act" href="programs.html#prog${lang === "en" ? "-en" : ""}"><b>${esc(p.actProg)} →</b><small>${esc(p.actProgSub)}</small></a>
        <a class="ph-act" href="programs.html#opp${lang === "en" ? "-en" : ""}"><b>${esc(p.actOpp)} →</b><small>${esc(p.actOppSub)}</small></a>
        <a class="ph-act" href="programs.html#gaps${lang === "en" ? "-en" : ""}"><b>${esc(p.actGaps)} →</b><small>${esc(p.actGapsSub)}</small></a>
        <a class="ph-act ph-act-cal" href="calendar.ics" download="lugano-budget-calendar.ics"><b>${esc(p.actCal)} ↓</b><small>${esc(p.actCalSub)}</small></a>
      </div>
      <details class="ph-how"><summary>${p.how}</summary>${p.howText.map((x) => `<p>${x}</p>`).join("")}<p>${t.neutral}</p><p><a href="${methodUrl()}" target="_blank" rel="noopener">${t.method} ↗</a></p><p>${esc(p.openData)}: <a href="data/agent/catalog.json" target="_blank" rel="noopener">${esc(p.openDataCatalog)} ↗</a> · <a href="data/agent/gaps.json" target="_blank" rel="noopener">${esc(p.openDataGaps)} ↗</a> · <a href="data/agent/programs.json" target="_blank" rel="noopener">${esc(p.openDataPrograms)} ↗</a> · <a href="calendar.ics" target="_blank" rel="noopener">${esc(p.openDataCal)} ↗</a> · <a href="llms.txt" target="_blank" rel="noopener">${esc(p.openDataIndex)} ↗</a></p></details>
      <p class="small ph-wide">${p.wide}</p>
    </section>`;
  }

  const gapOf = (s) => (mode === "pct" ? s.p : s.c - s.b);
  const byGap = (x, y) => (gapOf(x) == null) - (gapOf(y) == null) || Math.abs(gapOf(y)) - Math.abs(gapOf(x));
  const modeRow = (title) => { const t = T[lang]; return `<div class="ph-row"><p class="eyebrow">${title}</p>
        <div class="seg ph-seg" role="group" aria-label="${esc(t.height)}">${["chf", "pct"].map((m) => `<button data-mode="${m}" aria-pressed="${m === mode}">${m === "chf" ? "CHF" : "%"}</button>`).join("")}</div></div>
      <div class="g-axis" aria-hidden="true"><span>${P().less}</span><span class="g-h">${hz()}</span><span>${P().more}</span></div>`; };
  // one row per star (a line, or a whole sector): its name, and a bar left or right of the budget line
  function gapRows(list) {
    const t = T[lang], max = Math.max(...list.map((s) => Math.abs(gapOf(s) ?? 0)), 1e-9), SPAN = 34;
    return list.map((s) => {
      const v = gapOf(s);
      let bar;
      if (v == null) bar = `<span class="g-na">${t.notBudget} · ${n(s.c, 2)} ${t.mio}</span>`;
      else {
        const w = Math.max(0.6, (Math.abs(v) / max) * SPAN), cls = onBudget(s) ? "on" : v > 0 ? "up" : "down";
        const txt = mode === "pct" ? `${sgn(v, 1)}%` : sgn(v, 2);
        bar = `<span class="g-bar ${cls}" data-css="left:${v >= 0 ? 50 : 50 - w}%;width:${w}%"></span><span class="g-val" data-css="left:calc(${v >= 0 ? 50 + w : 50}% + 6px)">${txt}</span>`;
      }
      // screen readers hear the line and its figures; the drawn bar is hidden from them
      const name = s.kind === "fn" ? L(s.f.name) : L(s.label);
      const said = `${s.code} ${name}: ${t.budget} ${n(s.b, 2)}, ${t.actual} ${n(s.c, 2)} ${t.mio}, ${devText(s)}`;
      return `<li><button class="ph-gap" data-go="${kOf()}/${s.code}" aria-label="${esc(said)}"><span class="g-lab"><i>${s.code}</i>${esc(name)}</span><span class="g-track" aria-hidden="true">${bar}</span></button></li>`;
    }).join("");
  }
  // wide screens, before a sector is chosen: the sectors themselves against their budget
  function sectors() {
    const t = T[lang], p = P();
    const list = stars.filter((s) => s.kind === "fn" && (s.b || s.c)).sort(byGap);
    return `<section class="ph-screen">
      <p class="eyebrow">${p.against}</p>
      <h2 class="ph-h">${t.W[view].tab}</h2>
      <p class="ph-sub">${p.pick}</p>
      ${modeRow(`${p.gapsT.split(" ")[0]} · ${p.gapsUnit[mode]}`)}
      <ol class="ph-gaps">${gapRows(list)}</ol>
    </section>`;
  }
  function sector(f) {
    const t = T[lang], p = P(), name = L(f.name);
    const lines = stars.filter((s) => s.kind === "line" && s.f === f && (s.b || s.c)).sort(byGap);
    const id = view === "fn" ? X.anchors[f.code] : null, st = id ? XS[id] : null;
    const rows = gapRows(lines);
    return `<section class="ph-screen">
      <button class="ph-back" data-back>‹ ${t.W[view].tab}</button>
      <p class="eyebrow">${Wd().slice} ${f.code}</p>
      <h2 class="ph-h">${esc(name)}</h2>
      <p class="ph-sub">${p.spentOf(n(f.c25), n(f.p25))} · ${gapSpan(f.p25, f.c25)}${netOf(f.p25, f.c25, f.rp25, f.rc25) == null ? "" : ` · ${t.net} ${sgn(netOf(f.p25, f.c25, f.rp25, f.rc25), 2)}`}</p>
      ${netOf(f.p25, f.c25, f.rp25, f.rc25) == null ? "" : netLineHtml(f.rnote)}${netSummary({ kind: "fn", code: f.code }, f.p25, f.c25, f.rp25, f.rc25)}
      ${st ? `<div class="ph-chips"><span class="ph-chip">${esc(L(st.label))}: <b>${p.perRes(val(st.value, st.unit, 0), esc(unitText(st.unit)), st.year)}</b></span>${st.rank ? `<span class="ph-chip">${esc(rankText(st.rank))}</span>` : ""}</div>` : ""}
      ${modeRow(`${p.gapsT}, ${p.gapsUnit[mode]}`)}
      <ol class="ph-gaps">${rows}</ol>
      <p class="small">${p.tapLine}</p>
      <button class="ph-cta" data-go="${kOf()}/${f.code}/scheda">${esc(p.all(name))} →</button>
    </section>`;
  }

  // ---------- "Le mie imposte": the municipal tax a visitor paid, split like the City's 2025 net costs (data/tax.js) ----------
  // State lives only here, in memory: never in the URL, localStorage or cookies. txBasis waits for TAX to know its default.
  function imposte() {
    const x = T[lang].tax;
    // on a wide screen, two columns: the input on the left, the result (#tx-body) on the right; #tx-more (notes, sources,
    // share) and what follows run under both. On a phone the same elements follow each other in this order.
    return `<section class="ph-screen tx">
      <div class="tx-cols"><div class="tx-left">
      <p class="eyebrow">${esc(x.eyebrow)}</p>
      <h1 class="ph-h">${esc(x.title)}</h1>
      <p class="ph-sub">${esc(x.lede)}</p>
      <label class="ph-sub" for="tx-amt">${esc(x.amountLabel)}</label>
      <div class="tx-field"><div class="ph-amt"><span>CHF</span><input id="tx-amt" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="${esc(x.amountPlaceholder)}" aria-describedby="tx-help tx-msg" value="${esc(txRaw)}"></div>
        <button class="tx-clear" data-txclear${txRaw ? "" : " hidden"}>${esc(x.clear)}</button></div>
      <p class="small">${esc(x.privacy)}</p>
      <p class="small" id="tx-help">${esc(x.amountHelp)}</p>
      <div class="ph-presets">${x.presets.map((v) => `<button data-txamt="${v}" aria-pressed="false">${n(v, 0)}</button>`).join("")}</div>
      <p class="small" id="tx-msg"></p>
      <p id="tx-live" class="sr" aria-live="polite" aria-atomic="true"></p>
      <p class="tx-disc">${esc(x.disclaimer)}</p>
      </div><div class="tx-body" id="tx-body"></div></div>
      <div class="tx-more" id="tx-more"></div>
      <p class="small">${x.toFranco(`<button class="tx-inline" data-go="franco">${esc(P().frTitle)}</button>`)}</p>
      <details class="ph-how" id="tx-how"></details>
    </section>`;
  }
  // what the field says: a value to split, or the message to show instead
  function txRead() {
    const r = TaxCalc.parseAmount(txRaw), e = T[lang].tax.errors;
    if (r.error === "empty") return { hint: e.empty };
    if (r.error) return { alert: r.error === "invalid" ? e.invalid(txRaw.trim()) : e[r.error] };
    if (r.value === 0) return { alert: e.zero };
    return { value: r.value, big: r.value > 1e7 };
  }
  // the result summary, spoken once after a pause. Errors stay on the error element (role=alert) and never land here.
  const txQuiet = () => { clearTimeout(txLiveTimer); const live = document.getElementById("tx-live"); if (live) live.textContent = ""; };
  const txSay = (text, wait) => {
    clearTimeout(txLiveTimer);
    txLiveTimer = setTimeout(() => {
      const live = document.getElementById("tx-live"), now = txRead();
      if (!live || now.value == null) { if (live) live.textContent = ""; return; }
      if (live.textContent !== text) live.textContent = text;
    }, wait);
  };
  function drawImposte(wait = 600) {
    const body = document.getElementById("tx-body"); if (!body) return;
    // the echo or the error first: it needs nothing from data/tax.js. The echo is not a live region.
    const got = txRead(), x = T[lang].tax, msg = document.getElementById("tx-msg"), inp = document.getElementById("tx-amt");
    msg.className = got.alert ? "small tx-err" : "small";
    if (got.alert) msg.setAttribute("role", "alert"); else msg.removeAttribute("role");
    msg.textContent = got.alert ?? got.hint ?? x.echo(n(got.value, 2));
    if (got.alert) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    main.querySelector("[data-txclear]").hidden = !inp.value;   // Cancella only while the field holds something
    for (const b of main.querySelectorAll("[data-txamt]")) b.setAttribute("aria-pressed", String(got.value === +b.dataset.txamt));
    if (got.value == null) txQuiet();
    // the split needs data/tax.js, loaded the first time this screen is drawn; if it cannot load, the result slot says so
    whenTax(() => { if (document.getElementById("tx-body") === body) fillImposte(got, wait); },
      () => { if (document.getElementById("tx-body") === body) { txQuiet(); body.innerHTML = `<p class="tx-err" role="alert">${esc(T[lang].moreFailTax)}</p>`; document.getElementById("tx-more").innerHTML = ""; } });
  }
  // printing: "Come è calcolato" prints open, then goes back to how the reader left it (style.css also shows it in print,
  // with ::details-content; this covers browsers without it)
  let txHowWasOpen = null;
  addEventListener("beforeprint", () => { const how = document.getElementById("tx-how"); if (!how) return; txHowWasOpen = how.open; how.open = true; });
  addEventListener("afterprint", () => { const how = document.getElementById("tx-how"); if (how && txHowWasOpen !== null) how.open = txHowWasOpen; txHowWasOpen = null; });
  // copy the link and say so in the live region; if the clipboard refuses, show the link selected in a read-only field
  function shareTx(btn) {
    const url = location.origin + location.pathname + btn.dataset.txshare, x = T[lang].tax;
    const said = () => { const live = document.getElementById("tx-live"); if (!live) return; clearTimeout(txLiveTimer); live.textContent = ""; txLiveTimer = setTimeout(() => { live.textContent = x.copied; }, 50); };
    const show = () => {
      let f = document.getElementById("tx-link");
      if (!f) { btn.insertAdjacentHTML("afterend", `<input id="tx-link" class="tx-link" type="text" readonly aria-label="${esc(x.shareBtn)}">`); f = document.getElementById("tx-link"); }
      f.value = url; f.focus(); f.select();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(said, show); else show();
  }
  function fillImposte(got, wait = 600) {
    const TAX = window.TAX, x = T[lang].tax, body = document.getElementById("tx-body"), more = document.getElementById("tx-more");
    txBasis ??= TAX.allocation.default;
    const seg = (key, id, opts, cur, label) => `<div class="seg ph-seg" role="group" aria-labelledby="${id}"><span id="${id}" class="sr">${esc(label)}</span>${Object.keys(opts).map((k) => `<button data-${key}="${k}" aria-pressed="${k === cur}">${esc(opts[k])}</button>`).join("")}</div>`;
    const toggles = `<div class="tx-toggles">${seg("txlevel", "tx-level-l", x.levels, txLevel, x.groups.level)}${seg("txbasis", "tx-basis-l", x.bases, txBasis, x.groups.basis)}<p class="small">${esc(x.basisHelp[txBasis])}</p></div>`;
    if (got.value == null) { txQuiet(); body.innerHTML = toggles; more.innerHTML = ""; fillHow(null); return; }
    const res = TaxCalc.allocate(got.value, TAX, { basis: txBasis, level: txLevel }), d = res.unit < 1 ? 2 : 0;
    const items = txLevel === "lines" ? TAX.lines : TAX.functions, byCode = new Map(items.map((it) => [it.code, it]));
    const nameOf = (it) => (txLevel === "lines" ? `${it.code} ${L(it.label)}` : L(it.name));
    const pct = (share) => (share < 0.0005 ? "<0.1%" : x.share(n(share * 100, 1)));
    const top = res.rows[0].share;
    const rows = res.rows.map((r) => {
      const it = byCode.get(r.code);
      // the tag's text is in the name cell; the bar repeats the share and stays out of the reading order. Each row and its bar
      // are one <tbody>, so print keeps them on one page without per-row break rules (which made Chrome overlap the notes)
      return `<tbody><tr>
        <td>${esc(nameOf(it))}${it.mandate ? cantTag({ cant: it.mandate }) : ""}</td>
        <td>${esc(pct(r.share))}</td>
        <td>CHF ${n(r.chf, d)}</td>
        <td><button class="tx-see" data-go="${esc(it.hash)}" data-push>${esc(x.seeLine)}</button></td>
      </tr>
      <tr class="tx-bar-row" aria-hidden="true"><td colspan="4"><div class="tx-bar" aria-hidden="true"><i data-css="--w:${((r.share / top) * 100).toFixed(1)}%"></i></div></td></tr></tbody>`;
    }).join("");
    const table = `<table class="tx-table"><caption class="sr">${esc(x.title)}</caption>
      <colgroup><col class="tx-c-name"><col class="tx-c-share"><col class="tx-c-chf"><col class="tx-c-more"></colgroup>
      <thead><tr><th scope="col">${esc(x.cols.name)}</th><th scope="col">${esc(x.cols.share)}</th><th scope="col">${esc(x.cols.chf)}</th><th scope="col">${esc(x.cols.more)}</th></tr></thead>
      ${rows}</table>`;
    // from CHF 100 the rows are whole francs and add up to the rounded amount: an amount with cents is then "circa" in the lede
    const [a, b] = res.rows.map((r) => ({ v: n(r.chf, d), n: nameOf(byCode.get(r.code)) }));
    // the part set by the Canton or a consortium: by line, from the rows; by function, from the mandated lines' shares on the same basis
    const mandatedChf = txLevel === "lines" ? res.mandatedChf
      : got.value * (txBasis === "net" ? TAX.functions.reduce((t, f) => t + f.shareNetMandated, 0) : TAX.lines.reduce((t, l) => t + (l.mandate ? l.shareGross : 0), 0));
    // lines that earn more than they cost get no share only on the net basis
    const notes = [mandatedChf > 0 ? x.mandated(n(mandatedChf, d), n((mandatedChf / got.value) * 100, 0)) : "", x.mandatedNone, txBasis === "net" ? x.offsets : ""].filter(Boolean);
    // the share button only for an amount a link can carry (whole francs 1..10'000'000); the link is made on click
    const link = TaxCalc.shareFragment(got.value, txBasis);
    const share = link ? `<div class="tx-share"><button class="tx-share-btn" data-txshare="${esc(link)}">${esc(x.shareBtn)}</button><p class="small">${esc(x.shareNote)}</p></div>` : "";
    // what this result rests on, in one place that also prints: accounts year, data version, basis, multiplier, the City's
    // two documents (from TAX.sources), and that it is an estimate
    const docs = ["consuntivo2025", "preventivo2025"].map((k) => TAX.sources[k]).filter((s) => s?.url)
      .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(" · ");
    const srcBlock = `<div class="tx-src"><p class="small"><b>${esc(x.srcT)}</b> ${esc(x.srcLine(TAX.year, x.basisName[txBasis], TAX.multiplier, TAX.dataVersion))}</p>
      ${docs ? `<p class="small">${docs}</p>` : ""}<p class="small">${esc(x.disclaimer)}</p></div>`;
    body.innerHTML = `${toggles}${got.big ? `<p class="tx-err" role="alert">${esc(x.errors.big)}</p>` : ""}<p class="ph-sub">${esc(b ? x.lede2(n(got.value, d), a, b, d === 0 && got.value % 1 !== 0) : "")}</p>
      ${table}`;
    inlineCss(body);
    more.innerHTML = `${notes.map((t) => `<p class="small">${esc(t)}</p>`).join("")}${srcBlock}${share}`;
    fillHow(got.value);
    const topIt = byCode.get(res.rows[0].code);
    txSay(x.live(n(got.value, d), res.rows.length, { n: nameOf(topIt), v: n(res.rows[0].chf, d) }), wait);
  }
  // the method, with the first row of the net split worked out: the sentence describes the net method, whatever the toggle says
  function fillHow(amt) {
    const TAX = window.TAX, x = T[lang].tax, how = document.getElementById("tx-how"), open = how.open, ex = amt ?? 1000;
    const res = TaxCalc.allocate(ex, TAX, { basis: "net", level: txLevel }), r = res.rows[0], d = res.unit < 1 ? 2 : 0;
    const it = (txLevel === "lines" ? TAX.lines : TAX.functions).find((i) => i.code === r.code);
    // a function's cost and revenue are its lines' with a positive net cost, the ones that make up its share
    const ls = txLevel === "lines" ? [it] : TAX.lines.filter((l) => l.fn === r.code && l.netMio > 0);
    const c = ls.reduce((t, l) => t + l.costMio, 0), rv = ls.reduce((t, l) => t + l.revenueMio, 0), m = TAX.multiplier;
    const filled = { year: m.year, pf: m.pf, pg: m.pg, pool: n(TAX.allocation.bases.net.poolMio, 1),
      ex: { n: txLevel === "lines" ? `${it.code} ${L(it.label)}` : L(it.name), c: n(c, 1), r: n(rv, 1), net: n(c - rv, 1), p: n(r.share * 100, 2), amt: n(ex, d), chf: n(r.exact, d) } };
    const src = Object.values(TAX.sources).map((s) => `<div>${esc(s.publisher)} · ${esc(s.title)}${s.pages ? ` · p. ${esc(s.pages)}` : ""}${s.url ? ` · <a href="${esc(s.url)}" target="_blank" rel="noopener">${T[lang].doc} ↗</a>` : ""}</div>`).join("");
    how.innerHTML = `<summary>${esc(x.howT)}</summary><p>${esc(x.howText(filled))}</p>
      <p class="small">${esc(x.limitsT)}</p><ul class="tx-limits">${x.limits.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      <p>${esc(x.multiplierNote(m))}</p>
      <p class="small">${esc(x.sourcesT)}</p><div class="src">${src}</div>
      <p class="small">${esc(x.version(TAX.dataVersion))}</p>`;
    how.open = open;
  }
  function franco() {
    const p = P();
    return `<section class="ph-screen">
      <p class="eyebrow">${p.frTitle}</p>
      ${viewSeg()}
      <label class="ph-sub" for="ph-amt">${p.frLabel}</label>
      <div class="ph-amt"><span>CHF</span><input id="ph-amt" type="number" inputmode="numeric" min="0" max="100000000" step="1" value="${amount}"></div>
      <div class="ph-presets">${[500, 1000, 2500, 5000].map((v) => `<button data-amt="${v}" aria-pressed="${v === amount}">${n(v, 0)}</button>`).join("")}</div>
      <p class="ph-sub" id="fr-lede" aria-live="polite"></p>
      <div class="fr-rows" id="fr-rows"></div>
      <p class="small">${p.frNote}</p>
      <p class="small">${p.frToTax(`<button class="tx-inline" data-go="imposte">${esc(T[lang].tax.title)}</button>`)}</p>
      <details class="ph-how" id="fr-calc" open></details>
    </section>`;
  }
  const REPO = "https://github.com/nslotus/stato-finanziario-di-lugano/blob/main/";
  function drawFranco() {
    const t = T[lang], p = P(), total = V.slices.reduce((s, f) => s + f.c25, 0);
    const rows = V.slices.map((f) => ({ name: L(f.name), c: f.c25, share: f.c25 / total })).sort((x, y) => y.share - x.share).map((r) => ({ ...r, chf: amount * r.share }));
    document.getElementById("fr-lede").textContent = p.frLede(n(amount, 0), { v: `CHF ${n(rows[0].chf, 0)}`, n: rows[0].name }, { v: `CHF ${n(rows[1].chf, 0)}`, n: rows[1].name });
    document.getElementById("fr-rows").innerHTML = rows.map((r) => `<div class="fr-row"><div class="fr-h"><span>${esc(r.name)}<small>${n(r.share * 100, 1)}% · ${n(r.c)} ${t.mio}</small></span><b>CHF ${n(r.chf, 0)}</b></div><div class="fr-sq" aria-hidden="true">${"<i></i>".repeat(Math.round(r.share * 100))}</div></div>`).join("");
    for (const b of main.querySelectorAll("[data-amt]")) b.setAttribute("aria-pressed", String(+b.dataset.amt === amount));
    // the method, with the first row worked out, and where the numbers come from: the accounts' message and the catalog
    const ex = rows[0], file = view === "org" ? "catalog/dicasteri.json" : "catalog/funzioni.json";
    const src = V.source.filter((s) => /consuntivo/.test(s.file));
    const calc = document.getElementById("fr-calc"), open = calc.open;
    calc.innerHTML = `<summary>${p.calcT}</summary><p>${p.calcText(Wd().slice.toLowerCase())}</p>
      <p>${esc(p.calcEx({ name: ex.name, c: n(ex.c), tot: n(total), share: n(ex.share * 100, 1), amt: n(amount, 0), chf: n(ex.chf, 0) }))}</p>
      <p class="small">${t.sources}</p>${srcHtml(src.length ? src : V.source, null)}
      <p class="small">${p.dataT}</p><div class="src"><div>${p.dataFile}: <a href="${REPO}${file}" target="_blank" rel="noopener">${file} ↗</a></div></div>
      <p><button class="ph-back" data-go="tabella">${p.toTable}</button></p>`;
    calc.open = open;
  }

  function table() {
    const t = T[lang], p = P();
    return `<section class="ph-screen">
      <p class="eyebrow">${t.table}</p>
      ${viewSeg()}
      <input id="ph-q" class="ph-search" type="search" autocomplete="off" placeholder="${esc(p.search)}" aria-label="${esc(p.search)}" value="${esc(query)}">
      <div class="seg ph-seg" role="group" aria-label="${esc(p.sortBy)}">${p.sorts.map((x, i) => `<button data-sort="${i}" aria-pressed="${i === sortBy}">${x}</button>`).join("")}</div>
      <ol class="ph-list" id="ph-list"></ol>
      <p class="small">${esc(t.cantNote)}</p><p class="small">${t.netLine}</p>
    </section>`;
  }
  const fold = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  function drawList() {
    const t = T[lang], q = fold(query.trim());
    const rows = stars.filter((s) => s.kind === "line" && (s.b || s.c) && (!q || s.code.startsWith(q) || fold(L(s.label)).includes(q) || fold(L(s.f.name)).includes(q)))
      .sort([(a, b) => Math.abs(b.c - b.b) - Math.abs(a.c - a.b), (a, b) => Math.abs(netOf(b.b, b.c, b.rb, b.rc) ?? 0) - Math.abs(netOf(a.b, a.c, a.rb, a.rc) ?? 0), (a, b) => b.c - a.c, (a, b) => a.code.localeCompare(b.code)][sortBy]);
    document.getElementById("ph-list").innerHTML = rows.length ? rows.map((s) => `<li><button class="ph-li" data-go="${kOf()}/${s.code}"><span class="l-c">${s.code}</span><span class="l-n">${esc(L(s.label))}${cantTag(s)}<small>${esc(L(s.f.name))}</small></span>
      <span class="l-v">${n(s.c, 2)}<small class="${s.c >= s.b ? "ph-up" : "ph-down"}">${sgn(s.c - s.b, 2)}</small>${(() => { const v = netOf(s.b, s.c, s.rb, s.rc); return v == null ? "" : `<small class="l-net">${t.net} ${sgn(v, 2)}</small>`; })()}</span></button></li>`).join("") : `<li class="small">${P().none}</li>`;
    for (const b of main.querySelectorAll("[data-sort]")) b.setAttribute("aria-pressed", String(+b.dataset.sort === sortBy));
    document.getElementById("ph-list").setAttribute("aria-label", `${t.table}: ${t.mio}`);
  }

  function wire(screen) {
    if (main.querySelector(".ph-tm")) fitTiles();
    if (screen === "franco") drawFranco();
    if (screen === "tabella") drawList();
    if (screen === "imposte") drawImposte();
    const amt = document.getElementById("ph-amt");
    if (amt) amt.oninput = () => { amount = Math.max(0, Math.min(1e8, Math.round(+amt.value || 0))); drawFranco(); };
    const q = document.getElementById("ph-q");
    if (q) q.oninput = () => { query = q.value; drawList(); };
    const tx = document.getElementById("tx-amt");
    if (tx) {
      tx.oninput = () => {
        const start = tx.selectionStart, end = tx.selectionEnd;
        txRaw = tx.value;
        drawImposte();
        // redrawing the result must not pull focus out of the field mid-typing
        if (document.activeElement !== tx) { tx.focus({ preventScroll: true }); try { tx.setSelectionRange(start, end); } catch { /* type=text always allows it */ } }
      };
      tx.onkeydown = (e) => { if (e.key === "Enter") e.preventDefault(); };   // Enter does not submit (no form: CSP form-action 'none'); Escape does not clear
    }
  }
  main.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.go) { sheetFrom = b; go(b.dataset.go, b.dataset.push != null); }
    else if (b.dataset.back != null) back("");
    else if (b.dataset.view) { if (view !== b.dataset.view) { setView(b.dataset.view); if (isSky(parse(here()).k)) go(""); else render(); } }
    else if (b.dataset.mode) { setMode(b.dataset.mode); render(); }
    else if (b.dataset.amt) { amount = +b.dataset.amt; document.getElementById("ph-amt").value = amount; drawFranco(); }
    else if (b.dataset.sort) { sortBy = +b.dataset.sort; drawList(); }
    else if (b.dataset.txamt) { txRaw = b.dataset.txamt; document.getElementById("tx-amt").value = txRaw; drawImposte(0); }
    else if (b.dataset.txclear != null) { txRaw = ""; const i = document.getElementById("tx-amt"); i.value = ""; drawImposte(); i.focus(); }
    else if (b.dataset.txlevel) { const k = b.dataset.txlevel; txLevel = k; drawImposte(0); main.querySelector(`[data-txlevel="${k}"]`)?.focus({ preventScroll: true }); }
    else if (b.dataset.txshare) shareTx(b);
    else if (b.dataset.txbasis) { const k = b.dataset.txbasis; txBasis = k; drawImposte(0); main.querySelector(`[data-txbasis="${k}"]`)?.focus({ preventScroll: true }); }
  });

  // ---------- a line's card, sliding up from the bottom ----------
  // with an amount entered on Le mie imposte: this line's part of it, on the basis chosen there (lines level). Nothing when
  // no amount is set, when data/tax.js has not loaded, or in the departments' view, whose cost centres are not TAX lines.
  // On the gross basis a line without a share gets no sentence: noShare ("earns more than it costs") is about net costs.
  function txSheetLine(s) {
    const TAX = window.TAX; if (!taxReady || !TAX || view !== "fn") return "";
    const got = txRead(), x = T[lang].tax, line = TAX.lines.find((l) => l.code === s.code);
    if (got.value == null || !line) return "";
    const basis = txBasis ?? TAX.allocation.default;
    if (basis === "net" && !(line.shareNet > 0)) return `<p class="tx-sheet">${esc(x.noShare)}</p>`;
    const res = TaxCalc.allocate(got.value, TAX, { basis, level: "lines" }), r = res.rows.find((row) => row.code === s.code), d = res.unit < 1 ? 2 : 0;
    if (!r) return "";
    return `<p class="tx-sheet">${esc(x.sheetLine(n(got.value, d), n(r.chf, d), r.share < 0.0005 ? "<0.1" : n(r.share * 100, 1)))}</p>`;
  }
  // the card is redrawn when the language, the height mode, the line, or the amount or basis behind its tax sentence change
  const sheetKey = (s) => `${lang}|${mode}|${s.code}|${txRaw}|${txBasis}`;
  function openSheet(s) {
    if (sheetCode === sheetKey(s) && !sheet.hidden) return;
    const t = T[lang], g = groupOf(s.code), own = s.text?.length ? [t.say, s.text[0], s.textPages?.[0]] : g && g.code !== s.code && g.text?.length ? [t.sayDiv, g.text[0], g.textPages?.[0]] : null;
    const fresh = sheet.hidden;
    sheet.style.setProperty("--hue", s.f.hue);
    sheet.innerHTML = `<div class="sh-dim" data-close></div>
      <div class="sh-card${fresh ? " in" : ""}" role="dialog" aria-modal="true" aria-labelledby="sh-h" tabindex="-1">
        <div class="sh-grip" aria-hidden="true"></div><button class="sh-x" data-close aria-label="${t.close}">×</button>
        <p class="eyebrow">${Wd().slice} ${s.f.code} · ${esc(L(s.f.name))}${g && g.code !== s.code ? ` · ${g.code} ${esc(tr(g.label))}` : ""}</p>
        <h2 id="sh-h"><i>${s.code}</i>${esc(L(s.label))}${cantTag(s)}</h2>
        <div class="dev ${side(s.p)}">${devText(s)}<small>${s.p == null || s.only ? "" : onBudget(s) ? (mode === "chf" ? t.onLineChf : t.onLine) : s.p >= 0 ? t.over : t.under}</small></div>
        ${bars(s.b, s.c)}${nums(s.b, s.c, s.rb, s.rc, s.rnote, true)}${txSheetLine(s)}${cantHtml(s)}
        ${s.whyNet ? whyHtml(s, 420, true, s.whyNet, T[lang].whyNet) : ""}${s.why ? whyHtml(s, 420) : own ? `<p class="say"><b>${own[0]}</b>«${esc(cutWords(own[1], 420))}»${pageOf(own[2])}</p>` : ""}
        ${pagesOf(s)}
        <details class="mini"><summary>${t.sources}</summary>${srcHtml(V.source, view === "fn" ? s.code : null)}</details>
        <button class="ph-cta" data-full>${P().full} →</button>
      </div>`;
    inlineCss(sheet); sheet.hidden = false; sheetCode = sheetKey(s);
    if (fresh) sheet.querySelector(".sh-card").focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true; sheet.innerHTML = ""; sheetCode = null;
    if (sheetFrom?.isConnected) sheetFrom.focus({ preventScroll: true });
  }
  const dismiss = () => { const { k, a } = parse(here()); back(drawnTab === "tabella" ? "tabella" : `${k}/${a[0]}`); };
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) dismiss();
    else if (e.target.closest("[data-full]")) go(`${here()}/scheda`);
  });
  // pull the grip down to close
  let pull = null;
  sheet.addEventListener("pointerdown", (e) => { if (!e.target.closest(".sh-grip")) return; pull = { y: e.clientY, id: e.pointerId }; e.target.setPointerCapture(e.pointerId); });
  sheet.addEventListener("pointermove", (e) => { if (!pull || e.pointerId !== pull.id) return; const card = sheet.querySelector(".sh-card"); card.style.transform = `translateY(${Math.max(0, e.clientY - pull.y)}px)`; });
  const endPull = (e) => { if (!pull || e.pointerId !== pull.id) return; const dy = e.clientY - pull.y; pull = null; const card = sheet.querySelector(".sh-card"); if (card) card.style.transform = ""; if (dy > 90) dismiss(); };
  sheet.addEventListener("pointerup", endPull); sheet.addEventListener("pointercancel", endPull);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && mq.matches && !sheet.hidden && !focus) dismiss(); });

  // ---------- the tab bar ----------
  const ICON = {
    settori: '<rect x="3" y="3" width="10" height="12" rx="1.5"/><rect x="15" y="3" width="6" height="7" rx="1.5"/><rect x="15" y="12" width="6" height="9" rx="1.5"/><rect x="3" y="17" width="10" height="4" rx="1.5"/>',
    franco: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 16V8h5M9.5 12h4"/>',
    quadro: '<path d="M4 20V10M9.5 20V4M15 20v-7M20.5 20V8"/>',
    tabella: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    imposte: '<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="M18 6L6 18"/>',
  };
  function writeTabs(tab) {
    const p = P(), names = { ...p.tabs, quadro: T[lang].ovBtn };
    tabsEl.innerHTML = Object.keys(ICON).map((k) => `<button data-tab="${k}"${k === tab ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${esc(names[k])}</button>`).join("");
  }
  tabsEl.setAttribute("aria-label", "Menu");
  tabsEl.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; const k = b.dataset.tab; sheetFrom = null; go(k === "settori" ? "" : k); });

  for (const l of ["it", "en"]) document.getElementById(`ph-${l}`).onclick = () => { if (lang === l) return; lang = l; writeText(); sheetCode = null; render(); if (pt) showStep(pt.i); else writeHint(); };

  // ---------- a short guided tour: five steps, opened from "?" or from a one-time offer; it never plays by itself ----------
  // Each step goes to its screen, outlines what it talks about and explains it in a small card. Moving elsewhere ends it.
  const ring = document.getElementById("ph-ring"), box = document.getElementById("ph-tourbox"), hint = document.getElementById("ph-hint");
  const STEPS = [{ r: "", el: ".ph-big" }, { r: "", el: ".ph-tm" }, { r: "settore/710", el: ".sh-card" }];
  let pt = null;
  const seenTour = () => { try { return localStorage.getItem("ph-tour") === "1"; } catch { return true; } };
  const markSeen = () => { try { localStorage.setItem("ph-tour", "1"); } catch {} };
  function writeHint() {
    const t = P().tour;
    hint.innerHTML = `<span>${t.hint}</span><button data-pt="start">${t.start}</button><button data-pt="nohint" aria-label="${T[lang].close}">×</button>`;
  }
  function startPt() { hint.hidden = true; markSeen(); pt = { i: 0 }; box.hidden = false; showStep(0); }
  function endPt() {
    if (!pt) return; pt = null; box.hidden = true; ring.hidden = true;
    document.getElementById("ph-tour").focus({ preventScroll: true });
  }
  function showStep(i) {
    const t = P().tour, s = STEPS[i]; pt.i = i;
    box.setAttribute("aria-label", t.btn);
    if (here() !== s.r) { pt.moving = true; stack[stack.length - 1] = s.r; history.replaceState(history.state, "", urlOf(s.r)); render(); pt.moving = false; }
    if (s.r === "") root.scrollTop = 0;
    box.innerHTML = `<button class="pt-x" data-pt="end" aria-label="${T[lang].close}">×</button><p class="pt-n">${t.btn} · ${t.count(i + 1, STEPS.length)}</p><p class="pt-t" aria-live="polite">${i === STEPS.length - 1 && mq.matches ? t.lastPhone : t.steps[i]}</p>
      <div class="pt-nav">${i ? `<button data-pt="back">${t.back}</button>` : ""}<button class="pt-go" data-pt="${i === STEPS.length - 1 ? "end" : "next"}">${i === STEPS.length - 1 ? t.done : t.next}</button></div>`;
    setTimeout(placeRing, s.el === ".sh-card" ? 320 : 30);
    box.querySelector(".pt-go").focus({ preventScroll: true });
  }
  function placeRing() {
    if (!pt) return;
    const el = document.querySelector(STEPS[pt.i].el); if (!el) { ring.hidden = true; return; }
    if (STEPS[pt.i].el === ".ph-gaps li") el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect(), pad = 6, top = Math.max(4, r.top - pad), bottom = Math.min(innerHeight - 4, r.bottom + pad);
    Object.assign(ring.style, { left: `${Math.max(4, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(innerWidth - 8, r.width + 2 * pad)}px`, height: `${Math.max(0, bottom - top)}px` });
    ring.hidden = false;
    // the box sits on the side away from what it explains; over a phone's line card it goes to the bottom, over the
    // sources, so the figures and the "Perché?" at the top of the card stay readable
    box.classList.toggle("at-top", !(mq.matches && STEPS[pt.i].el === ".sh-card") && (top + bottom) / 2 > innerHeight * 0.45);
    box.classList.toggle("at-left", !mq.matches && r.left + r.width / 2 > innerWidth / 2);
  }
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pt]"); if (!b) return; const a = b.dataset.pt;
    if (a === "next") showStep(pt.i + 1); else if (a === "back") showStep(pt.i - 1); else { endPt(); go(""); }
  });
  hint.addEventListener("click", (e) => { const b = e.target.closest("[data-pt]"); if (!b) return; if (b.dataset.pt === "start") startPt(); else { hint.hidden = true; markSeen(); } });
  document.getElementById("ph-tour").onclick = () => (pt ? endPt() : startPt());
  root.addEventListener("scroll", () => { if (pt) placeRing(); }, { passive: true });
  addEventListener("resize", () => { if (pt) placeRing(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && pt) endPt(); });

  // ---------- switching between the phone and the sky ----------
  // every screen opens on these views; on a wide screen the reader may choose the sky instead ("✦ Esplorate il cielo"),
  // and that choice is kept in this browser
  let tiles = true; try { tiles = localStorage.getItem("cielo-layout") !== "sky"; } catch {}
  const want = () => mq.matches || tiles;
  let shown = want();                                    // which layout is on screen; after start() it changes only in apply()
  function apply() {
    shown = want();
    document.body.classList.toggle("phone", shown);
    document.body.classList.toggle("wide", shown && !mq.matches);
    document.body.classList.toggle("sky", !shown);
    root.hidden = !shown; tabsEl.hidden = !shown;
    if (!shown) { closeSheet(); endPt(); hint.hidden = true; }
  }
  function start() { apply(); stack = [here()]; render(); if (!seenTour() && !here()) { writeHint(); hint.hidden = false; } }
  // turning a tablet or resizing a window across 720px swaps the layouts; resize is checked too, because the media
  // query's own change event does not always arrive
  function swap() {
    if (want() === shown) { if (shown && document.body.classList.contains("wide") === mq.matches) { apply(); drawn = ""; render(); } return; }
    apply();
    if (shown) { if (tour) stopTour(); intro.hidden = true; peek.hidden = true; sel = null; drawn = ""; start(); }
    else { stack = [here()]; placeTopButtons(); resize(); writeText(); watchSlice(); applyRoute(); }
  }
  mq.addEventListener("change", swap);
  addEventListener("resize", () => { if (shown && main.querySelector(".ph-tm")) fitTiles(); });
  document.fonts?.ready.then(() => { if (shown && main.querySelector(".ph-tm")) fitTiles(); });
  addEventListener("resize", swap);
  function setTiles(on) { tiles = on; try { localStorage.setItem("cielo-layout", on ? "tiles" : "sky"); } catch {} swap(); }
  // the sky has no #imposte screen: leaving it for the sky clears the address first, or the sky would hand it straight back
  document.getElementById("ph-sky").onclick = () => { if (parse(here()).k === "imposte") history.replaceState(history.state, "", location.pathname + location.search); setTiles(false); };
  // when the second data file arrives, a line's card open on screen gets the City's explanation
  const refresh = () => { sheetCode = null; drawn = ""; render(); };
  phoneUI = { active: () => shown, start, sync, route, setTiles, refresh };
}
