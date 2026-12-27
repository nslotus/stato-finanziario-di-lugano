"use strict";
(() => {
  const DATA = window.AGENT_UI || { programs: [], gaps: [] };
  const REPO_ISSUES = "https://github.com/nslotus/stato-finanziario-di-lugano/issues/";

  const T = {
    it: {
      back: "← Bilancio 2025",
      title: "Programmi pubblici e lacune dei dati",
      lede: "Iniziative, formazione e sostegni citati nei documenti archiviati della Città di Lugano, e le 7 lacune ancora da pubblicare.",
      tabProg: "Programmi",
      tabOpp: "Dati",
      tabGaps: "Lacune (7)",
      oppRoles: { all: "Tutti", suppliers: "Fornitori", property: "Immobili", business: "Imprese" },
      oppIntro: "Quadro sintetico per fornitori, imprese, investitori immobiliari e residenti: commesse pubbliche, investimenti pianificati, 22 beni da vendere, debito e indicatori fiscali. Ogni valore proviene dai documenti archiviati.",
      applyPortal: "Portale / Domanda",
      search: "Cercate per nome, categoria o voce…",
      all: "Tutti",
      aud: {
        residents: "Residenti",
        seniors: "Anziani",
        businesses: "Imprese",
        job_seekers: "In cerca di lavoro",
        students: "Studenti",
        nonprofits: "Enti non profit",
      },
      cat: {
        training: "Formazione",
        subsidy: "Sussidio",
        grant: "Contributo",
        contribution: "Contributo",
        initiative: "Iniziativa",
        procurement: "Appalti",
        energy: "Energia",
        other: "Servizio",
      },
      count: (n, tot) => `${n} di ${tot} voci`,
      empty: "Nessun programma corrisponde ai filtri.",
      openSrc: "Fonte ufficiale",
      linked: "Riferimento bilancio",
      statusCheck: "Verificate scadenze e requisiti sulla fonte ufficiale",
      progNote: "Ogni link punta al documento archiviato o ufficiale indicato nel repository. Nessuna scadenza o regola inventata. Per segnalare un aggiornamento o un bando aperto, aprite una issue.",
      gapsIntro: "Queste 7 lacune documentate in src/missing.json non sono ancora pubblicate in forma completa. Ogni scheda include l'ente titolare, i campi mancanti e una bozza di richiesta LTrasp pronta da copiare.",
      holder: "Ente",
      window: "Finestra prevista",
      fields: "Campi mancanti",
      foiLabel: "Bozza richiesta LTrasp / FOI",
      copy: "Copia testo",
      copied: (num) => `Copiato — incollate in email o Issue #${num}`,
      issueLink: "Vai alla issue GitHub",
      calLink: "Calendario del bilancio (.ics) ↓",
      relevance: { very_high: "Rilevanza molto alta", high: "Rilevanza alta", medium: "Rilevanza media", low: "Rilevanza bassa" },
      docTitle: "Lugano: programmi pubblici e lacune dei dati",
    },
    en: {
      back: "← 2025 budget",
      title: "Public programs and data gaps",
      lede: "Initiatives, training, and support cited in Lugano's archived public documents, plus the 7 gaps not yet published.",
      tabProg: "Programs",
      tabOpp: "Data",
      tabGaps: "Gaps (7)",
      oppRoles: { all: "All", suppliers: "Suppliers", property: "Property", business: "Business" },
      oppIntro: "Snapshot for suppliers, businesses, real-estate investors, and residents: public contracts, planned investments, 22 assets to sell, debt, and tax indicators. Every value comes from archived documents.",
      applyPortal: "Portal / Apply",
      search: "Search by name, category, or budget line…",
      all: "All",
      aud: {
        residents: "Residents",
        seniors: "Seniors",
        businesses: "Businesses",
        job_seekers: "Job seekers",
        students: "Students",
        nonprofits: "Nonprofits",
      },
      cat: {
        training: "Training",
        subsidy: "Subsidy",
        grant: "Grant",
        contribution: "Contribution",
        initiative: "Initiative",
        procurement: "Procurement",
        energy: "Energy",
        other: "Service",
      },
      count: (n, tot) => `${n} of ${tot} entries`,
      empty: "No programs match your filters.",
      openSrc: "Official source",
      linked: "Budget reference",
      statusCheck: "Confirm current deadlines and eligibility on the official source",
      progNote: "Every link points to the archived or official document referenced in this repository. No deadlines or eligibility rules are invented. Open a GitHub Issue to flag updates or open calls.",
      gapsIntro: "These 7 gaps documented in src/missing.json are not yet fully published. Each card lists the data holder, missing fields, and a copy-ready FOI / LTrasp request draft.",
      holder: "Holder",
      window: "Expected window",
      fields: "Missing fields",
      foiLabel: "FOI / LTrasp request draft",
      copy: "Copy draft",
      copied: (num) => `Copied — paste into email or Issue #${num}`,
      issueLink: "Open GitHub Issue",
      calLink: "Budget calendar (.ics) ↓",
      relevance: { very_high: "Very high relevance", high: "High relevance", medium: "Medium relevance", low: "Low relevance" },
      docTitle: "Lugano: public programs and data gaps",
    },
  };

  let lang = location.hash.includes("-en") || location.hash === "#en" ? "en" : "it";
  let tab = location.hash.startsWith("#gaps") ? "gaps" : location.hash.startsWith("#opp") ? "opp" : "prog";
  let audience = "all";
  let oppRole = "all";
  let query = "";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v) => (typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("de-CH", { maximumFractionDigits: Math.abs(v) >= 100 ? 1 : 2 }) : "—");
  const L = (v) => (typeof v === "string" ? v : v && typeof v === "object" ? v[lang] || v.it || v.en || "" : "");
  const fold = (s) => String(s ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const byId = (id) => document.getElementById(id);

  function renderChips() {
    const t = T[lang];
    const keys = ["all", "residents", "seniors", "businesses", "job_seekers", "students", "nonprofits"];
    byId("pg-aud").innerHTML = keys
      .map((k) => `<button type="button" class="pg-chip" data-aud="${k}" aria-pressed="${audience === k}">${esc(k === "all" ? t.all : t.aud[k])}</button>`)
      .join("");
    for (const btn of byId("pg-aud").querySelectorAll("[data-aud]")) {
      btn.addEventListener("click", () => {
        audience = btn.dataset.aud;
        renderChips();
        renderPrograms();
      });
    }
  }

  function renderPrograms() {
    const t = T[lang];
    const q = fold(query.trim());
    const items = (DATA.programs || []).filter((p) => {
      if (audience !== "all" && !(p.eligibility || []).includes(audience)) return false;
      if (!q) return true;
      const hay = fold(`${p.id} ${L(p.title)} ${p.category} ${t.cat[p.category] || ""} ${p.linkedIndicator || ""} ${p.linkedLine || ""}`);
      return hay.includes(q);
    });
    byId("pg-count").textContent = t.count(items.length, (DATA.programs || []).length);
    byId("pg-list").innerHTML = items.length
      ? items
          .map((p) => {
            const tags = (p.eligibility || []).map((a) => `<span class="pg-tag">${esc(t.aud[a] || a)}</span>`).join("");
            const ref = [p.linkedIndicator, p.linkedLine].filter(Boolean).join(" · ") || "—";
            return `<article class="pg-card">
              <div class="pg-card-top"><span class="pg-cat">${esc(t.cat[p.category] || p.category)}</span><span class="pg-ref">${esc(ref)}</span></div>
              <h2>${esc(L(p.title))}</h2>
              <div class="pg-tags">${tags}</div>
              <p class="small pg-status">${esc(t.statusCheck)}</p>
              <div class="pg-links">
                ${p.applicationUrl ? `<a class="pg-link" href="${esc(p.applicationUrl)}" target="_blank" rel="noopener">${esc(t.applyPortal)} ↗</a>` : ""}
                ${p.officialUrl ? `<a class="pg-link pg-link-sec" href="${esc(p.officialUrl)}" target="_blank" rel="noopener">${esc(t.openSrc)} ↗</a>` : ""}
              </div>
            </article>`;
          })
          .join("")
      : `<p class="small">${esc(t.empty)}</p>`;
  }

  function renderGaps() {
    const t = T[lang];
    byId("pg-gaps-intro").textContent = t.gapsIntro;
    byId("pg-gaps").innerHTML = (DATA.gaps || [])
      .map((g) => {
        const draft = L(g.foiTemplate);
        return `<article class="pg-card">
          <div class="pg-card-top">
            <span class="pg-cat">#${esc(g.issue)} · ${esc(t.relevance[g.commercialRelevance] || "")}</span>
            <a class="pg-ref" href="${REPO_ISSUES}${esc(g.issue)}" target="_blank" rel="noopener">${esc(t.issueLink)} ↗</a>
          </div>
          <h2>${esc(L(g.title))}</h2>
          <p class="pg-qtext">${esc(L(g.question))}</p>
          <p class="small"><b>${esc(t.holder)}:</b> ${esc(L(g.holder))}${g.expectedReleaseWindow ? ` · <b>${esc(t.window)}:</b> ${esc(g.expectedReleaseWindow)}` : ""}</p>
          <p class="small">${esc(L(g.missing))}</p>
          <div class="pg-tags">${(g.missingFields || []).map((f) => `<span class="pg-tag pg-mono">${esc(f)}</span>`).join("")}</div>
          <details class="ph-how">
            <summary>${esc(t.foiLabel)}</summary>
            <p class="pg-foi">${esc(draft)}</p>
            <p><button type="button" class="pg-chip pg-copy" data-copy="${esc(g.issue)}">${esc(t.copy)}</button></p>
          </details>
        </article>`;
      })
      .join("");
    for (const btn of byId("pg-gaps").querySelectorAll("[data-copy]")) {
      btn.addEventListener("click", async () => {
        const g = (DATA.gaps || []).find((x) => String(x.issue) === btn.dataset.copy);
        if (!g) return;
        const text = L(g.foiTemplate);
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = T[lang].copied(g.issue);
          setTimeout(() => { btn.textContent = T[lang].copy; }, 2200);
        } catch {
          btn.textContent = T[lang].copy;
        }
      });
    }
  }

  const OPP_ROLES = {
    suppliers: new Set(["economia.commesse", "finanze.piano-investimenti"]),
    property: new Set(["finanze.piano-rivalorizzazioni", "finanze.piano-debito", "economia.transazioni", "economia.sfitto"]),
    business: new Set(["finanze.imposte-pg", "economia.utile-pg", "economia.pg-senza-utile", "economia.forme-giuridiche", "economia.addetti"]),
  };

  function renderOppRoles() {
    const t = T[lang];
    const keys = ["all", "suppliers", "property", "business"];
    byId("pg-opp-role").innerHTML = keys
      .map((k) => `<button type="button" class="pg-chip" data-role="${k}" aria-pressed="${oppRole === k}">${esc(t.oppRoles[k])}</button>`)
      .join("");
    for (const btn of byId("pg-opp-role").querySelectorAll("[data-role]")) {
      btn.addEventListener("click", () => {
        oppRole = btn.dataset.role;
        renderOppRoles();
        renderOpp();
      });
    }
  }

  function renderOpp() {
    const t = T[lang];
    byId("pg-opp-intro").textContent = t.oppIntro;
    const allow = oppRole === "all" ? null : OPP_ROLES[oppRole];
    const opps = (DATA.opportunities || []).filter((o) => !allow || allow.has(o.id));
    const kpiIds = new Set(["finanze.piano-debito", "economia.transazioni", "economia.sfitto", "finanze.imposte-pg", "economia.utile-pg", "economia.pg-senza-utile", "economia.forme-giuridiche", "economia.addetti"]);
    const kpis = opps.filter((o) => kpiIds.has(o.id));
    const featured = opps.filter((o) => !kpiIds.has(o.id));
    const kpiHtml = kpis.length
      ? `<div class="pg-grid">${kpis.map((o) => `<article class="pg-card">
          <div class="pg-card-top"><span class="pg-cat">${esc(o.year)}</span><span class="pg-ref">${esc(o.id)}</span></div>
          <h2>${esc(L(o.label))}</h2>
          <p class="pg-kpi">${esc(fmt(o.value))} <small>${esc(o.unit)}</small></p>
        </article>`).join("")}</div>`
      : "";
    const featHtml = featured.map((o) => {
      const chartsHtml = (o.charts || []).map((c) => {
        const max = Math.max(...c.data.map((r) => Math.abs(r.value || 0)), 1e-9);
        const rows = c.data.slice(0, 12).map((r) => {
          const pct = Math.max(1, Math.round((Math.abs(r.value || 0) / max) * 100));
          return `<div class="pg-bar-row"><div class="pg-bar-lbl"><span>${esc(L(r.label))}</span><b>${esc(fmt(r.value))} ${esc(c.unit)}</b></div><div class="pg-bar-track"><i data-w="${pct}"></i></div></div>`;
        }).join("");
        return `<div class="pg-chart"><h3>${esc(L(c.title))}</h3>${rows}</div>`;
      }).join("");
      return `<article class="pg-card pg-opp-card">
        <div class="pg-card-top"><span class="pg-cat">${esc(o.year)}</span><span class="pg-ref">${esc(o.id)}</span></div>
        <h2>${esc(L(o.label))}</h2>
        <p class="pg-kpi">${esc(fmt(o.value))} <small>${esc(o.unit)}</small></p>
        ${chartsHtml}
      </article>`;
    }).join("");
    const root = byId("pg-opp");
    root.innerHTML = featHtml + kpiHtml;
    for (const el of root.querySelectorAll("i[data-w]")) el.style.width = `${el.dataset.w}%`;
  }

  function render() {
    const t = T[lang];
    document.documentElement.lang = lang;
    document.title = t.docTitle;
    byId("pg-back").textContent = t.back;
    byId("pg-h1").textContent = t.title;
    byId("pg-lede").textContent = t.lede;
    byId("pg-tab-prog").textContent = t.tabProg;
    byId("pg-tab-opp").textContent = t.tabOpp;
    byId("pg-tab-gaps").textContent = t.tabGaps;
    byId("pg-q").placeholder = t.search;
    byId("pg-q").setAttribute("aria-label", t.search);
    byId("pg-prog-note").textContent = t.progNote;
    byId("pg-cal").textContent = t.calLink;
    byId("pg-it").setAttribute("aria-pressed", String(lang === "it"));
    byId("pg-en").setAttribute("aria-pressed", String(lang === "en"));
    byId("pg-tab-prog").setAttribute("aria-selected", String(tab === "prog"));
    byId("pg-tab-opp").setAttribute("aria-selected", String(tab === "opp"));
    byId("pg-tab-gaps").setAttribute("aria-selected", String(tab === "gaps"));
    byId("pg-panel-prog").hidden = tab !== "prog";
    byId("pg-panel-opp").hidden = tab !== "opp";
    byId("pg-panel-gaps").hidden = tab !== "gaps";
    renderChips();
    renderPrograms();
    renderOppRoles();
    renderOpp();
    renderGaps();
  }

  byId("pg-it").addEventListener("click", () => { lang = "it"; render(); });
  byId("pg-en").addEventListener("click", () => { lang = "en"; render(); });
  byId("pg-tab-prog").addEventListener("click", () => { tab = "prog"; render(); });
  byId("pg-tab-opp").addEventListener("click", () => { tab = "opp"; render(); });
  byId("pg-tab-gaps").addEventListener("click", () => { tab = "gaps"; render(); });
  byId("pg-q").addEventListener("input", (e) => { query = e.target.value; renderPrograms(); });

  render();
})();
