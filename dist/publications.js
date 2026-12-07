(() => {
  "use strict";

  const ORCID = "0000-0001-7062-5450";
  // GitHub Actions fetches OpenAlex once daily. Visitors consume the same
  // dated, reproducible JSON instead of each making their own API requests.
  const VALID_TYPES = new Set(["article", "review", "book-chapter", "preprint"]);
  const YEAR_OVERRIDES = new Map([
    // These two articles appeared online in 2024, but belong to 2025 journal volumes.
    ["10.1039/d4dt03437f", 2025],
    ["10.1007/s11030-024-10868-y", 2025],
    // Online on 24 Nov 2026, in Surfaces and Interfaces volume 104 (2027).
    ["10.1016/j.surfin.2026.111324", 2027]
  ]);
  // The SSRN record is an earlier version of this journal article. Show only
  // the definitive, peer-reviewed citation, even when OpenAlex lists both.
  const SUPERSEDED_DOIS = new Set(["10.2139/ssrn.7507490"]);
  const TITLE_CORRECTIONS = new Map([
    ["10.1093/jambio/lxad162", "Natural cordiaquinones as strategies to inhibit the growth and biofilm formation of methicillin-sensitive and methicillin-resistant Staphylococcus spp."],
    ["10.13052/jsame2245-4551.2015004", "Robustness of DFT predictions of the charge transfer mechanism for self-assembled monolayers modified with ferrocene on Au(111)"],
    ["10.1016/j.foodres.2017.10.045", "Lycopene-rich extract from red guava (Psidium guajava L.) displays cytotoxic effect against human breast adenocarcinoma cell line MCF-7 via an apoptotic-like pathway"],
    ["10.1016/j.surfin.2026.111324", "Covalent sp³ rehybridization governs charge transport at functionalized graphene electrochemical interfaces"],
    ["10.1021/acsomega.6c07742", "Isotopic control of safranin O photophysics revealed by combined spectroscopy–DFT analysis and validated in energized mitochondrial membrane models"]
  ]);
  const VENUE_CORRECTIONS = new Map([
    ["10.1016/j.surfin.2026.111324", "Surfaces and Interfaces · 104 (2027) · 111324"]
  ]);
  // Curated with the KonoLab coordinator on 21 Nov 2026. Keys are DOI values,
  // rather than OpenAlex IDs, so the tags survive live catalog refreshes.
  // An empty array is a deliberate decision to leave a publication untagged.
  const RESEARCH_LINE_ASSIGNMENTS = new Map([
    // 2027 journal issue (online in November 2026)
    ["10.1016/j.surfin.2026.111324", [4]],
    // 2026
    ["10.1021/acsomega.6c07742", [1]],
    ["10.1016/j.cbi.2026.112191", [2]],
    ["10.1016/j.electacta.2026.148348", [3]],
    // 2025
    ["10.1021/acsaem.5c01973", [4]],
    ["10.1021/acsomega.5c06384", [1]],
    ["10.1021/acsenergylett.5c01678", []],
    ["10.1002/adma.202508100", [3]],
    ["10.1016/j.ijbiomac.2025.146199", [1]],
    ["10.1016/j.electacta.2025.146563", [1]],
    ["10.1021/acs.biochem.4c00621", [2, 3]],
    ["10.1039/d4dt03437f", [4]],
    ["10.1039/d4nr03359k", [4]],
    ["10.1016/j.toxicon.2025.108234", [1]],
    ["10.1007/s11030-024-10868-y", [1]],
    // 2024–2021
    ["10.1021/acssuschemeng.3c08218", [1]],
    ["10.1002/admt.202400623", [1]],
    ["10.1063/5.0204996", [2]],
    ["10.1093/jambio/lxad162", [1]],
    ["10.1111/jcmm.17292", [1]],
    ["10.1007/978-3-030-94988-4_1", [4]],
    ["10.1098/rspb.2021.1531", [1]],
    ["10.1016/j.electacta.2021.138025", [4]],
    // 2020
    ["10.1016/j.enmm.2020.100383", [1]],
    ["10.1016/j.apsusc.2020.147103", [4]],
    ["10.3390/biom10040512", [1]],
    ["10.1021/acsanm.0c00115", [4]],
    ["10.1038/s41598-020-58531-4", [2]],
    ["10.21577/0103-5053.20200065", [4]],
    // 2019–2017
    ["10.1007/s00894-019-4149-6", [1]],
    ["10.1016/j.jep.2019.111941", [1]],
    ["10.1016/j.ijbiomac.2019.01.206", [1]],
    ["10.1039/c8nr03893g", [4]],
    ["10.1016/j.foodres.2017.10.045", [1]],
    ["10.1021/acs.energyfuels.7b02002", [1]],
    ["10.1021/acscatal.7b00272", [3]],
    ["10.1016/j.molstruc.2017.01.081", [1]],
    ["10.1039/c7ra02017a", [4]],
    // 2016–2010
    ["10.1080/00958972.2016.1182162", [1]],
    ["10.1039/c6ra19307b", [4]],
    ["10.1007/s00894-015-2642-0", [1]],
    ["10.13052/jsame2245-4551.2015004", [1, 4]],
    ["10.1021/jp506425c", [1, 4]],
    ["10.1371/journal.pone.0066702", [1]],
    ["10.1007/s10751-010-0246-8", [1]],
    ["10.1007/978-94-007-1269-0_7", [1]]
  ]);
  const RESEARCH_LINE_METADATA = {
    1: {
      en: "MOLECULAR REDOX",
      pt: "REDOX MOLECULAR",
      ariaEn: "Molecular redox spectroscopy and electronic descriptors",
      ariaPt: "Espectroscopia redox molecular e descritores eletrônicos"
    },
    2: {
      en: "ENZYMATIC ACTIVE SITES",
      pt: "SÍTIOS ATIVOS ENZIMÁTICOS",
      ariaEn: "Enzymatic active sites and charge transfer",
      ariaPt: "Sítios ativos enzimáticos e transferência de carga"
    },
    3: {
      en: "MULTISCALE MODELING & AI",
      pt: "MODELAGEM MULTIESCALA E IA",
      ariaEn: "Multiscale modeling and artificial intelligence",
      ariaPt: "Modelagem multiescala e inteligência artificial"
    },
    4: {
      en: "ELECTRODES & INTERFACES",
      pt: "ELETRODOS E INTERFACES",
      ariaEn: "Electrodes and interfaces",
      ariaPt: "Eletrodos e interfaces"
    }
  };

  const results = document.getElementById("pub-results");
  const searchInput = document.getElementById("pub-search");
  const yearSelect = document.getElementById("pub-year");
  if (!results || !searchInput || !yearSelect) return;

  let publications = [];
  let sourceTimestamp = "2026-11-26";
  let sourceKind = "snapshot";
  let snapshotRecords = [];
  let annualCitations = [];
  let currentTrend = "works";
  let trendObserver;

  const language = () => document.documentElement.lang.startsWith("pt") ? "pt" : "en";
  const translation = (en, pt) => language() === "pt" ? pt : en;
  const byId = id => document.getElementById(id);
  const unaccent = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function setTranslatedText(element, en, pt) {
    if (!element) return;
    element.dataset.en = en;
    element.dataset.pt = pt;
    element.textContent = translation(en, pt);
  }

  function formatDate(date) {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(date)) ? `${date}T12:00:00Z` : date);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString(language() === "pt" ? "pt-BR" : "en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  function doiKey(value) {
    return String(value || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase();
  }

  function safeDoiLink(doi) {
    const key = doiKey(doi);
    return /^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/i.test(key) ? `https://doi.org/${encodeURI(key)}` : null;
  }

  function normalize(record) {
    if (!VALID_TYPES.has(record.type) || !safeDoiLink(record.doi)) return null;
    const doi = doiKey(record.doi);
    if (SUPERSEDED_DOIS.has(doi)) return null;
    return {
      title: TITLE_CORRECTIONS.get(doi) || String(record.title || record.display_name || "").replace(/\s+/g, " ").trim(),
      date: String(record.date || record.publication_date || `${record.year || record.publication_year}-01-01`),
      year: YEAR_OVERRIDES.get(doi) || Number(record.year || record.publication_year),
      venue: VENUE_CORRECTIONS.get(doi) || String(record.venue || record.primary_location?.source?.display_name || ""),
      type: record.type,
      doi,
      citations: Math.max(0, Number(record.citations ?? record.cited_by_count) || 0)
    };
  }

  function uniqueSorted(records) {
    const seen = new Set();
    return records.map(normalize).filter(record => {
      if (!record || !record.title || !Number.isFinite(record.year) || seen.has(record.doi)) return false;
      seen.add(record.doi);
      return true;
    }).sort((a, b) => (b.year - a.year) || b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  }

  function paperTypeLabel(type) {
    if (type === "preprint") return translation("Preprint", "Preprint");
    if (type === "review") return translation("Review", "Revisão");
    if (type === "book-chapter") return translation("Book chapter", "Capítulo");
    return translation("Journal article", "Artigo");
  }

  function makeText(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value;
    return element;
  }

  function makePublicationRow(paper) {
    const article = document.createElement("article");
    article.className = "pub-item";
    const accent = makeText("span", "pub-item-accent", "");
    accent.setAttribute("aria-hidden", "true");
    article.append(accent);

    const body = document.createElement("div");
    body.className = "pub-item-body";
    const metadata = makeText("div", "pub-item-meta", `${paper.venue || paperTypeLabel(paper.type)} · ${paperTypeLabel(paper.type)}`);
    const title = makeText("h3", "", paper.title);
    const footer = document.createElement("div");
    footer.className = "pub-item-footer";
    footer.append(makeText("span", "pub-doi", `DOI: ${paper.doi}`));
    body.append(metadata, title, footer);
    for (const line of RESEARCH_LINE_ASSIGNMENTS.get(paper.doi) || []) {
      const info = RESEARCH_LINE_METADATA[line];
      if (!info) continue;
      const lineTag = makeText("a", `pub-research-tag line-${line}`, translation(`RESEARCH LINE 0${line} · ${info.en}`, `LINHA 0${line} · ${info.pt}`));
      lineTag.href = "#research";
      lineTag.setAttribute("aria-label", translation(`Explore research line ${line}: ${info.ariaEn}`, `Conheça a linha ${line}: ${info.ariaPt}`));
      footer.append(lineTag);
    }

    const link = document.createElement("a");
    link.className = "pub-item-link";
    link.href = safeDoiLink(paper.doi);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", translation(`Open article: ${paper.title}`, `Abrir artigo: ${paper.title}`));
    link.append(makeText("span", "", "DOI"), makeText("span", "", "↗"));
    article.append(body, link);
    return article;
  }

  function updateYearOptions() {
    const selected = yearSelect.value;
    yearSelect.replaceChildren();
    const all = document.createElement("option");
    all.value = "all";
    setTranslatedText(all, "All years", "Todos os anos");
    yearSelect.append(all);
    for (const year of [...new Set(publications.map(p => p.year))].sort((a, b) => b - a)) {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = String(year);
      yearSelect.append(option);
    }
    yearSelect.value = [...yearSelect.options].some(o => o.value === selected) ? selected : "all";
  }

  function renderResults() {
    const query = unaccent(searchInput.value.trim());
    const year = yearSelect.value;
    const filtered = publications.filter(paper => (year === "all" || String(paper.year) === year) &&
      unaccent(`${paper.title} ${paper.venue} ${paper.doi}`).includes(query));
    const grouped = new Map();
    for (const paper of filtered) {
      if (!grouped.has(paper.year)) grouped.set(paper.year, []);
      grouped.get(paper.year).push(paper);
    }

    const fragment = document.createDocumentFragment();
    for (const [yearKey, papers] of grouped) {
      const section = document.createElement("section");
      section.className = "pub-year-section";
      const heading = document.createElement("div");
      heading.className = "pub-year-heading";
      heading.append(makeText("h3", "", String(yearKey)));
      heading.append(makeText("span", "", `${papers.length} ${translation(papers.length === 1 ? "publication" : "publications", papers.length === 1 ? "publicação" : "publicações")}`));
      section.append(heading);
      papers.forEach(paper => section.append(makePublicationRow(paper)));
      fragment.append(section);
    }
    results.replaceChildren(fragment);
    byId("pub-empty").hidden = filtered.length !== 0;
    setTranslatedText(byId("pub-record-summary"),
      `${filtered.length} of ${publications.length} publications`,
      `${filtered.length} de ${publications.length} publicações`);
  }

  function updateMetrics() {
    const formatNumber = number => new Intl.NumberFormat(language() === "pt" ? "pt-BR" : "en-US").format(number);
    byId("home-pub-count").textContent = formatNumber(publications.length);
    setTranslatedText(byId("pub-updated"), `Last update: ${formatDate(sourceTimestamp)}`, `Última atualização: ${formatDate(sourceTimestamp)}`);
    setTranslatedText(byId("pub-sync-state"),
      sourceKind === "daily" ? "OpenAlex · daily update via GitHub Actions" : "Bibliography · last available snapshot",
      sourceKind === "daily" ? "OpenAlex · atualização diária pelo GitHub Actions" : "Bibliografia · último catálogo disponível");
  }

  function renderTrend() {
    const chart = byId("pub-trend-chart");
    if (!chart) return;
    const citations = currentTrend === "citations";
    const now = new Date().getFullYear();
    const years = citations
      ? annualCitations.map(row => ({ year: row.year, value: row.citations }))
      : (() => {
          if (!publications.length) return [];
          const counts = new Map();
          publications.forEach(p => counts.set(p.year, (counts.get(p.year) || 0) + 1));
          const earliest = Math.min(...publications.map(p => p.year));
          const latest = Math.max(now, ...publications.map(p => p.year));
          return Array.from({ length: latest - earliest + 1 }, (_, index) => ({
            year: earliest + index, value: counts.get(earliest + index) || 0
          }));
        })();
    const total = years.reduce((sum, point) => sum + point.value, 0);
    const largest = Math.max(1, ...years.map(point => point.value));
    const formatNumber = value => new Intl.NumberFormat(language() === "pt" ? "pt-BR" : "en-US").format(value);
    const worksButton = byId("pub-trend-works");
    const citationsButton = byId("pub-trend-citations");
    worksButton.setAttribute("aria-pressed", String(!citations));
    citationsButton.setAttribute("aria-pressed", String(citations));
    chart.dataset.series = currentTrend;
    chart.classList.remove("is-inview");
    setTranslatedText(byId("pub-trend-caption"),
      citations ? "Citations in the available period" : "Publications by year",
      citations ? "Citações no período disponível" : "Publicações por ano");
    byId("pub-trend-total").textContent = years.length ? formatNumber(total) : "—";
    byId("pub-trend-range").textContent = years.length ? `${years[0].year} — ${years[years.length - 1].year}` : "";
    const note = byId("pub-trend-note");
    if (citations && !years.length) {
      setTranslatedText(note,
        "Annual citations will appear after the first successful daily OpenAlex synchronization.",
        "As citações anuais aparecerão após a primeira sincronização diária bem-sucedida com o OpenAlex.");
    } else if (citations) {
      setTranslatedText(note,
        "OpenAlex author profile: citations RECEIVED in each year (not papers published that year). Coverage starts in 2012. This series may cover works outside the curated bibliography and differs from Google Scholar.",
        "Perfil do autor no OpenAlex: citações RECEBIDAS em cada ano (não artigos publicados naquele ano). Cobertura desde 2012. A série pode incluir trabalhos fora da bibliografia revisada e difere do Google Scholar.");
    } else {
      setTranslatedText(note,
        "Counts from the curated DOI bibliography below, including reviewed journal-year corrections. Select a nonempty bar to filter the articles by that year.",
        "Contagem da bibliografia de DOIs revisada abaixo, incluindo correções do ano dos periódicos. Selecione uma barra com artigos para filtrar a lista por ano.");
    }
    setTranslatedText(byId("pub-trend-date"),
      `Source: OpenAlex · ${formatDate(sourceTimestamp)}`,
      `Fonte: OpenAlex · ${formatDate(sourceTimestamp)}`);
    const fragment = document.createDocumentFragment();
    for (const [index, point] of years.entries()) {
      const column = makeText("div", "pub-trend-column", "");
      column.title = `${point.year} · ${formatNumber(point.value)}`;
      const value = makeText("span", "pub-trend-value", point.value ? formatNumber(point.value) : "·");
      const track = makeText("div", "pub-trend-track", "");
      const bar = makeText("span", "pub-trend-bar", "");
      bar.style.height = `${Math.max(1.5, point.value / largest * 100)}%`;
      bar.style.setProperty("--bar-delay", `${Math.min(index * 33, 500)}ms`);
      if (!citations && point.value) {
        const button = makeText("button", "pub-trend-bar-button", "");
        button.type = "button";
        button.setAttribute("aria-label", translation(
          `Show ${point.value} publication(s) from ${point.year}`,
          `Ver ${point.value} publicação(ões) de ${point.year}`));
        button.title = `${point.year} · ${point.value}`;
        button.append(bar);
        button.addEventListener("click", () => {
          yearSelect.value = String(point.year);
          renderResults();
          byId("pub-results").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        track.append(button);
      } else {
        track.append(bar);
      }
      const year = makeText("span", "pub-trend-year", String(point.year).slice(-2));
      year.title = String(point.year);
      column.append(value, track, year);
      fragment.append(column);
    }
    chart.replaceChildren(fragment);
    chart.setAttribute("aria-label", translation(
      `${citations ? "Citations received" : "Publications"} by year: ${years.map(p => `${p.year}: ${p.value}`).join(", ")}`,
      `${citations ? "Citações recebidas" : "Publicações"} por ano: ${years.map(p => `${p.year}: ${p.value}`).join(", ")}`));
    if (!trendObserver && "IntersectionObserver" in window) {
      trendObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("is-inview"); });
      }, { threshold: 0.1 });
      trendObserver.observe(chart);
    } else if (!trendObserver || (!chart.closest(".page")?.hidden && chart.getBoundingClientRect().top < window.innerHeight)) {
      requestAnimationFrame(() => chart.classList.add("is-inview"));
    }
  }

  function loadRecords(records, timestamp, kind) {
    const clean = uniqueSorted(records);
    if (!clean.length) return;
    publications = clean;
    sourceTimestamp = timestamp;
    sourceKind = kind;
    updateYearOptions();
    updateMetrics();
    renderResults();
    renderTrend();
  }

  async function init() {
    try {
      const response = await fetch("./publications-snapshot.json", { cache: "default" });
      if (!response.ok) throw new Error(`Snapshot status ${response.status}`);
      const snapshot = await response.json();
      if (snapshot.orcid !== ORCID || !Array.isArray(snapshot.records)) throw new Error("Invalid snapshot");
      snapshotRecords = snapshot.records;
      loadRecords(snapshotRecords, snapshot.snapshot_date, "snapshot");
    } catch (error) {
      setTranslatedText(byId("pub-sync-state"), "Publication snapshot unavailable", "Catálogo inicial indisponível");
    }

    for (const file of ["openalex-daily.json", "openalex-snapshot.json"]) {
      try {
        await loadOpenAlex(file);
        break;
      } catch (_) {
        // Try the checked-in OpenAlex snapshot before retaining the editorial catalog alone.
      }
    }
  }

  async function loadOpenAlex(file) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);
    try {
      const response = await fetch(`./${file}`, { signal: controller.signal, cache: "no-cache" });
      if (!response.ok) throw new Error(`OpenAlex data status ${response.status}`);
      const payload = await response.json();
      if (payload.schema_version !== 2 || payload.orcid !== ORCID ||
          !Array.isArray(payload.records) || payload.records.length < 10 ||
          !payload.records.every(record => Array.isArray(record.coauthors)) ||
          !Array.isArray(payload.annual_citations) || !payload.annual_citations.length ||
          !Number.isFinite(Date.parse(payload.fetched_at))) {
        throw new Error("Invalid OpenAlex bundle");
      }
      const source = file === "openalex-daily.json" && !payload.snapshot_fallback ? "daily" : "openalex-snapshot";
      annualCitations = payload.annual_citations.filter(row => Number.isInteger(row.year) &&
        Number.isInteger(row.citations) && row.citations >= 0).sort((a, b) => a.year - b.year);
      loadRecords([...payload.records, ...snapshotRecords], payload.fetched_at, source);

      const rawByDoi = new Map(payload.records.map(record => [doiKey(record.doi), record]));
      const papers = uniqueSorted(payload.records).map(paper => ({
        ...paper,
        topics: RESEARCH_LINE_ASSIGNMENTS.get(paper.doi) || [],
        coauthors: rawByDoi.get(paper.doi).coauthors
      }));
      window.dispatchEvent(new CustomEvent("konolab:collaboration-data", {
        detail: { papers, topics: RESEARCH_LINE_METADATA, timestamp: payload.fetched_at, source }
      }));
    } finally {
      clearTimeout(timeout);
    }
  }

  searchInput.addEventListener("input", renderResults);
  yearSelect.addEventListener("change", renderResults);
  byId("pub-trend-works")?.addEventListener("click", () => { currentTrend = "works"; renderTrend(); });
  byId("pub-trend-citations")?.addEventListener("click", () => { currentTrend = "citations"; renderTrend(); });
  window.addEventListener("konolab:language", () => {
    searchInput.placeholder = translation(searchInput.dataset.placeholderEn, searchInput.dataset.placeholderPt);
    updateYearOptions();
    updateMetrics();
    renderResults();
    renderTrend();
  });
  searchInput.placeholder = translation(searchInput.dataset.placeholderEn, searchInput.dataset.placeholderPt);
  init();
})();
