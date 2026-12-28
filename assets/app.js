/* YunShow Open Research & Trade Utilities — Interactive Client-Side Engine
 * Zero external dependencies, zero trackers, 100% browser-local execution.
 */
(function () {
  "use strict";

  const PAGE_LANG = (document.documentElement.dataset.lang || "en").toLowerCase();
  const DATA_URL = document.documentElement.dataset.benchmarkUrl || "./assets/data/benchmark-2026-q4.json";

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeMdCell(val) {
    return String(val ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  }

  const I18N = {
    en: {
      copied: "Copied to clipboard",
      copyFail: "Copy blocked by browser permissions",
      best: "Lowest",
      noMatch: "No matching records for this filter.",
      loadErr: "Serve over HTTP/HTTPS to load benchmark JSON.",
      bandStrong: "Buyer-Ready (>= 75)",
      bandModerate: "Below Buyer Threshold (56–74)",
      bandCritical: "High Conversion Leakage (< 56)",
      allClear: "All 12 checkpoints passed.",
      ptsUnit: "pts",
      mdHeader: "| Supplier | Incoterm | Landed / Unit (USD) | Tooling / Unit | Annual Total (USD) | Delta vs Best |",
      summaryTitle: "B2B Storefront Readiness Summary",
      scorePrefix: "Score",
      prioPrefix: "Top Priority Areas",
      aria: ["Supplier", "Incoterm", "Annual Qty", "Unit Price", "Tooling", "Freight", "Duty %", "THC"],
    },
    zh: {
      copied: "已复制到剪贴板",
      copyFail: "当前浏览器未授予剪贴板权限",
      best: "最低",
      noMatch: "当前筛选条件下无匹配项。",
      loadErr: "请通过 HTTP/HTTPS 打开页面以加载基准数据 JSON。",
      bandStrong: "达标可放量（≥ 75 分）",
      bandModerate: "低于买方回查线（56–74 分）",
      bandCritical: "高流失风险（< 56 分）",
      allClear: "12 项核心核查点已全部通过。",
      ptsUnit: "分",
      mdHeader: "| 供应商 | 贸易术语 | 到岸单价 (USD) | 模具分摊/件 | 年度总成本 (USD) | 较最低价偏差 |",
      summaryTitle: "外贸独立站专业度评估摘要",
      scorePrefix: "评估得分",
      prioPrefix: "优先修复维度",
      aria: ["供应商", "贸易术语", "年采购量", "单价", "模具费", "运保费", "关税%", "目的港港杂"],
    },
    de: {
      copied: "In Zwischenablage kopiert",
      copyFail: "Zwischenablage im Browser blockiert",
      best: "Bestpreis",
      noMatch: "Keine Treffer für diesen Filter.",
      loadErr: "Bitte über HTTP/HTTPS öffnen, um die Benchmark-JSON-Daten zu laden.",
      bandStrong: "Einkaufsbereit (>= 75)",
      bandModerate: "Unter Käufer-Referenzlinie (56–74)",
      bandCritical: "Hoher Conversion-Verlust (< 56)",
      allClear: "Alle 12 Prüfpunkte erfüllt.",
      ptsUnit: "Pkt.",
      mdHeader: "| Lieferant | Incoterm | Landed / Stk. (USD) | Werkzeug / Stk. | Jahreskosten (USD) | Abw. vs. Best |",
      summaryTitle: "B2B-Website-Reifegrad Zusammenfassung",
      scorePrefix: "Gesamtpunktzahl",
      prioPrefix: "Priorisierte Handlungsfelder",
      aria: ["Lieferant", "Incoterm", "Jahresmenge", "Stückpreis", "Werkzeugkosten", "Fracht", "Zollsatz %", "Ziel-THC"],
    },
    es: {
      copied: "Copiado al portapapeles",
      copyFail: "Portapapeles bloqueado por el navegador",
      best: "Menor",
      noMatch: "Sin registros coincidentes.",
      loadErr: "Abra mediante HTTP/HTTPS para cargar el JSON del benchmark.",
      bandStrong: "Apto para Compradores (>= 75)",
      bandModerate: "Bajo Umbral de Comprador (56–74)",
      bandCritical: "Alta Fuga de Conversión (< 56)",
      allClear: "Los 12 puntos de verificación aprobados.",
      ptsUnit: "pts",
      mdHeader: "| Proveedor | Incoterm | Costo / Ud. (USD) | Molde / Ud. | Total Anual (USD) | Var. vs. Menor |",
      summaryTitle: "Resumen de Madurez Web B2B",
      scorePrefix: "Puntuación",
      prioPrefix: "Áreas Prioritarias",
      aria: ["Proveedor", "Incoterm", "Volumen Anual", "Precio Unitario", "Herramental", "Flete", "Arancel %", "THC"],
    },
  };

  const T = I18N[PAGE_LANG] || I18N.en;

  function copyWithFeedback(text, fbEl) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      if (fbEl) fbEl.textContent = T.copyFail;
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        if (fbEl) {
          fbEl.textContent = T.copied;
          setTimeout(() => (fbEl.textContent = ""), 2200);
        }
      })
      .catch(() => {
        if (fbEl) fbEl.textContent = T.copyFail;
      });
  }

  // Theme toggle
  const themeBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("yunshow_docs_theme");
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }
  if (themeBtn) {
    const syncThemeLabel = () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      themeBtn.textContent = dark ? (themeBtn.dataset.light || "Light") : (themeBtn.dataset.dark || "Dark");
    };
    syncThemeLabel();
    themeBtn.addEventListener("click", () => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("yunshow_docs_theme", "light");
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("yunshow_docs_theme", "dark");
      }
      syncThemeLabel();
    });
  }

  // ---------- 1. Benchmark Explorer ----------
  let benchmarkData = null;
  let activeSection = "regions";
  const labelField = PAGE_LANG === "zh" ? "label_zh" : (PAGE_LANG === "de" ? "label_de" : (PAGE_LANG === "es" ? "label_es" : "label_en"));

  function renderBenchmark() {
    const host = document.getElementById("benchmarkBars");
    if (!host || !benchmarkData) return;
    const filterEl = document.getElementById("benchmarkFilter");
    const needle = (filterEl ? filterEl.value : "").trim().toLowerCase();

    const sectionMeta = {
      regions: { list: benchmarkData.regions, countKey: "count", pctKey: "share_pct" },
      verticals: { list: benchmarkData.verticals, countKey: "count", pctKey: "share_pct" },
      modes: { list: benchmarkData.procurement_modes, countKey: "count", pctKey: "share_pct" },
      certifications: { list: benchmarkData.certifications, countKey: "mentions", pctKey: "mention_rate_pct" },
      countries: { list: benchmarkData.top_countries, countKey: "count", pctKey: "share_pct" },
    }[activeSection];

    const filtered = sectionMeta.list.filter((item) => {
      if (!needle) return true;
      const blob = [item.key, item.label_en, item.label_zh, item.label_de, item.label_es].join(" ").toLowerCase();
      return blob.includes(needle);
    });

    if (!filtered.length) {
      host.innerHTML = `<p class="ref-note">${escapeHtml(T.noMatch)}</p>`;
      return;
    }

    const maxPct = Math.max(...filtered.map((x) => Number(x[sectionMeta.pctKey])), 1);
    host.innerHTML = filtered
      .map((item) => {
        const pct = Number(item[sectionMeta.pctKey]);
        const cnt = Number(item[sectionMeta.countKey]);
        const width = Math.max(4, Math.round((pct / maxPct) * 100));
        return `
          <div class="bar-row">
            <div class="bar-label">${escapeHtml(item[labelField])}</div>
            <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
            <div class="bar-stat">${cnt} · ${pct.toFixed(1)}%</div>
          </div>`;
      })
      .join("");
  }

  document.querySelectorAll("[data-bm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-bm-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSection = btn.dataset.bmTab;
      renderBenchmark();
    });
  });

  const filterInput = document.getElementById("benchmarkFilter");
  if (filterInput) {
    filterInput.addEventListener("input", renderBenchmark);
  }

  fetch(DATA_URL)
    .then((r) => r.json())
    .then((json) => {
      benchmarkData = json;
      renderBenchmark();
    })
    .catch(() => {
      const host = document.getElementById("benchmarkBars");
      if (host) host.innerHTML = `<p class="ref-note">${escapeHtml(T.loadErr)}</p>`;
    });

  // ---------- 2. Interactive Landed-Cost Comparator ----------
  const DEFAULT_QUOTES_BY_LANG = {
    en: [
      { supplier: "Factory Alpha (Ningbo)", incoterm: "FOB Ningbo", qty: 3000, unit: 14.20, tooling: 6000, freight: 0.85, duty: 4.5, thc: 0.35 },
      { supplier: "Factory Beta (Qingdao)", incoterm: "CIF Rotterdam", qty: 3000, unit: 15.10, tooling: 4500, freight: 0.00, duty: 4.5, thc: 0.55 },
      { supplier: "Factory Gamma (Shenzhen)", incoterm: "EXW Shenzhen", qty: 3000, unit: 13.40, tooling: 7500, freight: 1.45, duty: 4.5, thc: 0.45 },
    ],
    zh: [
      { supplier: "工厂 Alpha（宁波）", incoterm: "FOB Ningbo", qty: 3000, unit: 14.20, tooling: 6000, freight: 0.85, duty: 4.5, thc: 0.35 },
      { supplier: "工厂 Beta（青岛）", incoterm: "CIF Rotterdam", qty: 3000, unit: 15.10, tooling: 4500, freight: 0.00, duty: 4.5, thc: 0.55 },
      { supplier: "工厂 Gamma（深圳）", incoterm: "EXW Shenzhen", qty: 3000, unit: 13.40, tooling: 7500, freight: 1.45, duty: 4.5, thc: 0.45 },
    ],
    de: [
      { supplier: "Werk Alpha (Ningbo)", incoterm: "FOB Ningbo", qty: 3000, unit: 14.20, tooling: 6000, freight: 0.85, duty: 4.5, thc: 0.35 },
      { supplier: "Werk Beta (Qingdao)", incoterm: "CIF Rotterdam", qty: 3000, unit: 15.10, tooling: 4500, freight: 0.00, duty: 4.5, thc: 0.55 },
      { supplier: "Werk Gamma (Shenzhen)", incoterm: "EXW Shenzhen", qty: 3000, unit: 13.40, tooling: 7500, freight: 1.45, duty: 4.5, thc: 0.45 },
    ],
    es: [
      { supplier: "Fábrica Alpha (Ningbo)", incoterm: "FOB Ningbo", qty: 3000, unit: 14.20, tooling: 6000, freight: 0.85, duty: 4.5, thc: 0.35 },
      { supplier: "Fábrica Beta (Qingdao)", incoterm: "CIF Rotterdam", qty: 3000, unit: 15.10, tooling: 4500, freight: 0.00, duty: 4.5, thc: 0.55 },
      { supplier: "Fábrica Gamma (Shenzhen)", incoterm: "EXW Shenzhen", qty: 3000, unit: 13.40, tooling: 7500, freight: 1.45, duty: 4.5, thc: 0.45 },
    ],
  };
  const DEFAULT_QUOTES = DEFAULT_QUOTES_BY_LANG[PAGE_LANG] || DEFAULT_QUOTES_BY_LANG.en;

  let quoteRows = DEFAULT_QUOTES.map((q) => ({ ...q }));

  function computeQuoteMetrics(rows) {
    const computed = rows.map((r) => {
      const qty = Math.max(1, Number(r.qty) || 1);
      const unit = Math.max(0, Number(r.unit) || 0);
      const tooling = Math.max(0, Number(r.tooling) || 0);
      const freight = Math.max(0, Number(r.freight) || 0);
      const dutyRate = Math.max(0, Number(r.duty) || 0) / 100;
      const thc = Math.max(0, Number(r.thc) || 0);
      const amort = tooling / qty;
      const dutiable = unit + amort + freight;
      const landed = Math.round((dutiable * (1 + dutyRate) + thc) * 100) / 100;
      return { ...r, amort, landed, total: Math.round(landed * qty) };
    });
    const minLanded = Math.min(...computed.map((c) => c.landed));
    return computed.map((c) => ({
      ...c,
      deltaPct: minLanded > 0 ? ((c.landed - minLanded) / minLanded) * 100 : 0,
      isBest: Math.abs(c.landed - minLanded) < 0.0001,
    }));
  }

  function updateCalculatedCells() {
    const tbody = document.getElementById("quoteBody");
    if (!tbody) return;
    const calc = computeQuoteMetrics(quoteRows);
    const trs = tbody.querySelectorAll("tr");
    calc.forEach((r, i) => {
      const tr = trs[i];
      if (!tr) return;
      tr.className = r.isBest ? "best-row" : "";
      const cLanded = tr.querySelector('[data-out="landed"]');
      const cTotal = tr.querySelector('[data-out="total"]');
      const cDelta = tr.querySelector('[data-out="delta"]');
      if (cLanded) cLanded.innerHTML = `<strong>$${r.landed.toFixed(2)}</strong>`;
      if (cTotal) cTotal.textContent = `$${r.total.toLocaleString("en-US")}`;
      if (cDelta) cDelta.innerHTML = r.isBest ? `<span class="best-badge">${escapeHtml(T.best)}</span>` : `+${r.deltaPct.toFixed(1)}%`;
    });
  }

  function renderQuotes() {
    const tbody = document.getElementById("quoteBody");
    if (!tbody) return;
    const a = T.aria;
    tbody.innerHTML = quoteRows
      .map(
        (r, i) => `
      <tr>
        <td><input class="name-inp" type="text" data-q-idx="${i}" data-q-key="supplier" value="${escapeHtml(r.supplier)}" aria-label="${escapeHtml(a[0])}"></td>
        <td><input class="incoterm-inp" type="text" data-q-idx="${i}" data-q-key="incoterm" value="${escapeHtml(r.incoterm)}" aria-label="${escapeHtml(a[1])}"></td>
        <td><input type="number" min="1" step="100" data-q-idx="${i}" data-q-key="qty" value="${r.qty}" aria-label="${escapeHtml(a[2])}"></td>
        <td><input type="number" min="0" step="0.1" data-q-idx="${i}" data-q-key="unit" value="${r.unit}" aria-label="${escapeHtml(a[3])}"></td>
        <td><input type="number" min="0" step="100" data-q-idx="${i}" data-q-key="tooling" value="${r.tooling}" aria-label="${escapeHtml(a[4])}"></td>
        <td><input type="number" min="0" step="0.05" data-q-idx="${i}" data-q-key="freight" value="${r.freight}" aria-label="${escapeHtml(a[5])}"></td>
        <td><input type="number" min="0" step="0.5" data-q-idx="${i}" data-q-key="duty" value="${r.duty}" aria-label="${escapeHtml(a[6])}"></td>
        <td><input type="number" min="0" step="0.05" data-q-idx="${i}" data-q-key="thc" value="${r.thc}" aria-label="${escapeHtml(a[7])}"></td>
        <td class="num-cell" data-out="landed"></td>
        <td class="num-cell" data-out="total"></td>
        <td class="num-cell" data-out="delta"></td>
      </tr>`
      )
      .join("");

    tbody.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.qIdx);
        const key = inp.dataset.qKey;
        quoteRows[idx][key] = inp.type === "number" ? Number(inp.value) : inp.value;
        updateCalculatedCells();
      });
    });
    updateCalculatedCells();
  }

  const resetQuotesBtn = document.getElementById("resetQuotes");
  if (resetQuotesBtn) {
    resetQuotesBtn.addEventListener("click", () => {
      quoteRows = DEFAULT_QUOTES.map((q) => ({ ...q }));
      renderQuotes();
    });
  }

  const copyQuotesBtn = document.getElementById("copyQuotesMd");
  if (copyQuotesBtn) {
    copyQuotesBtn.addEventListener("click", () => {
      const calc = computeQuoteMetrics(quoteRows).sort((a, b) => a.landed - b.landed);
      const lines = [
        T.mdHeader,
        "|---|---|---:|---:|---:|---:|",
        ...calc.map(
          (r) =>
            `| ${escapeMdCell(r.supplier)} | ${escapeMdCell(r.incoterm)} | $${r.landed.toFixed(2)} | $${r.amort.toFixed(2)} | $${r.total.toLocaleString("en-US")} | ${r.isBest ? T.best : `+${r.deltaPct.toFixed(1)}%`} |`
        ),
      ];
      copyWithFeedback(lines.join("\n"), document.getElementById("quoteCopyFb"));
    });
  }

  renderQuotes();

  // ---------- 3. Interactive 12-Point Storefront Readiness Scorer ----------
  function recalcScore() {
    const checkboxes = Array.from(document.querySelectorAll("input[data-sf-pts]"));
    if (!checkboxes.length) return;

    let total = 0;
    const dimGaps = new Map();
    checkboxes.forEach((cb) => {
      const pts = Number(cb.dataset.sfPts);
      const dimName = cb.dataset.sfDim;
      if (cb.checked) {
        total += pts;
      } else {
        dimGaps.set(dimName, (dimGaps.get(dimName) || 0) + pts);
      }
    });

    const numEl = document.getElementById("sfScoreNum");
    const meterEl = document.getElementById("sfScoreMeter");
    const bandEl = document.getElementById("sfScoreBand");
    const prioEl = document.getElementById("sfPriorities");

    if (numEl) numEl.textContent = `${total} / 100`;
    if (meterEl) meterEl.style.width = `${total}%`;
    if (bandEl) {
      bandEl.className = "band-pill " + (total >= 75 ? "band-strong" : total >= 56 ? "band-moderate" : "band-critical");
      bandEl.textContent = total >= 75 ? T.bandStrong : total >= 56 ? T.bandModerate : T.bandCritical;
    }
    if (prioEl) {
      const ranked = Array.from(dimGaps.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (!ranked.length) {
        prioEl.innerHTML = `<li>${escapeHtml(T.allClear)}</li>`;
      } else {
        prioEl.innerHTML = ranked
          .map(([name, gap]) => `<li>${escapeHtml(name)} (-${gap} ${escapeHtml(T.ptsUnit)})</li>`)
          .join("");
      }
    }
  }

  document.querySelectorAll("input[data-sf-pts]").forEach((cb) => {
    cb.addEventListener("change", recalcScore);
  });

  const copySfBtn = document.getElementById("copySfSummary");
  if (copySfBtn) {
    copySfBtn.addEventListener("click", () => {
      const scoreText = document.getElementById("sfScoreNum")?.textContent || "";
      const bandText = document.getElementById("sfScoreBand")?.textContent || "";
      const prios = Array.from(document.querySelectorAll("#sfPriorities li")).map((li, i) => `${i + 1}. ${li.textContent}`);
      const text = `${T.summaryTitle}\n${T.scorePrefix}: ${scoreText} (${bandText})\n${T.prioPrefix}:\n${prios.join("\n")}`;
      copyWithFeedback(text, document.getElementById("sfCopyFb"));
    });
  }

  recalcScore();
})();
