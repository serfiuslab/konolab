(() => {
  "use strict";

  const ORCID = "0000-0001-7062-5450";
  const OPENALEX_API = `https://api.openalex.org/works?filter=authorships.author.orcid:${ORCID}&per_page=100&sort=publication_date:desc`;
  const CACHE_KEY = "konolab-openalex-publications-v2";
  const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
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
  let sourceTimestamp = "2026-11-18";
  let sourceKind = "snapshot";
  let snapshotRecords = [];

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

  function validateOpenAlexAuthor(record) {
    return Array.isArray(record.authorships) && record.authorships.some(authorship => {
      const author = authorship.author || {};
      return String(author.orcid || "").endsWith(ORCID) ||
        (Array.isArray(author.observed_orcids) && author.observed_orcids.some(id => String(id).endsWith(ORCID)));
    });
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
      sourceKind === "live" ? "Synced with OpenAlex via ORCID" : "Verified catalog snapshot · live refresh pending",
      sourceKind === "live" ? "Sincronizado com OpenAlex via ORCID" : "Catálogo salvo · consulta ao vivo pendente");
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

    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.records) && Date.now() - cached.savedAt < CACHE_TTL_MS) {
        loadRecords([...cached.records, ...snapshotRecords], cached.timestamp, "live");
        return;
      }
    } catch (_) { /* Browsers may disable local storage. */ }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);
    try {
      const response = await fetch(OPENALEX_API, { signal: controller.signal, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`OpenAlex status ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload.results)) throw new Error("Invalid OpenAlex response");
      const records = payload.results.filter(validateOpenAlexAuthor).filter(p => VALID_TYPES.has(p.type) && safeDoiLink(p.doi));
      if (records.length < 10) throw new Error("Suspiciously incomplete OpenAlex response");
      const timestamp = new Date().toISOString();
      // Preserve newly verified papers that may not yet be indexed by OpenAlex.
      // Live records come first, so their citation counts take precedence.
      loadRecords([...records, ...snapshotRecords], timestamp, "live");
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ records, timestamp, savedAt: Date.now() })); } catch (_) { /* Ignore cache errors. */ }
    } catch (_) {
      setTranslatedText(byId("pub-sync-state"),
        "Using the verified catalog snapshot · OpenAlex temporarily unavailable",
        "Exibindo catálogo salvo · consulta ao OpenAlex indisponível no momento");
    } finally {
      clearTimeout(timeout);
    }
  }

  searchInput.addEventListener("input", renderResults);
  yearSelect.addEventListener("change", renderResults);
  window.addEventListener("konolab:language", () => {
    searchInput.placeholder = translation(searchInput.dataset.placeholderEn, searchInput.dataset.placeholderPt);
    updateYearOptions();
    updateMetrics();
    renderResults();
  });
  searchInput.placeholder = translation(searchInput.dataset.placeholderEn, searchInput.dataset.placeholderPt);
  init();
})();
