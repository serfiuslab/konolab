(() => {
  "use strict";

  // The team page lists seven IC students. Filipe additionally confirmed Luana.
  // OpenAlex IDs are linked only where the full name was verified in the export.
  const mentees = [
    { name: "José Gabriel Aulísio de Oliveira" },
    { name: "Daniel Castilho de Oliveira-Neto", id: "https://openalex.org/A5119060945" },
    { name: "Larissa Caroline Alves Pires" },
    { name: "Natanael Ferreira Santos do Carmo" },
    { name: "Felipe Passini", coSupervision: true },
    { name: "Maria Laura Maffei" },
    { name: "Íris Eduarda Forcel Roncada" },
    { name: "Luana Cristina Italiano Faria", id: "https://openalex.org/A5103118991", confirmedByFilipe: true, graduatedAndLeftYear: 2020 }
  ];

  const byId = id => document.getElementById(id);
  const pt = () => document.documentElement.lang.startsWith("pt");
  const t = (en, br) => pt() ? br : en;
  const count = n => t(`${n} joint ${n === 1 ? "work" : "works"}`,
    `${n} ${n === 1 ? "trabalho" : "trabalhos"} em conjunto`);
  const mentorship = () => t("Undergraduate mentoring", "Orientação de IC");
  const formerMentee = () => t("Former undergraduate research mentee", "Ex-aluna de iniciação científica");
  const namespace = "http://www.w3.org/2000/svg";
  let map;
  let mapRequested = false;
  let data = { papers: [], topics: {}, timestamp: "", source: "" };

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function shape(parent, tag, attributes) {
    const node = document.createElementNS(namespace, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }

  function panels(key, national) {
    const fields = ["from", "to", "topic", ...(national ? ["minimum"] : [])];
    return {
      national, fields: Object.fromEntries(fields.map(field => [field, byId(`${key}-${field}`)])),
      graphic: byId(`${key}-graphic`), status: byId(`${key}-status`),
      choices: byId(`${key}-choices`), evidence: byId(`${key}-evidence`),
      selected: null, entries: new Map()
    };
  }

  const national = panels("observatory", true);
  const global = panels("global-collaborations", false);
  const views = [national, global];

  function options(view) {
    const years = [...new Set(data.papers.map(paper => paper.year))].sort((a, b) => a - b);
    const yearOptions = years.map(year => [year, year]);
    const topics = Object.entries(data.topics).map(([id, labels]) => [id, t(labels.ariaEn, labels.ariaPt)]);
    const sets = {
      from: [["", t("Any year", "Qualquer ano")], ...yearOptions],
      to: [["", t("Any year", "Qualquer ano")], ...yearOptions],
      topic: [["", t("All topics", "Todos os temas")], ...topics,
        ["untagged", t("Work without a curated topic", "Trabalhos sem tema atribuído")]],
      minimum: Array.from({ length: Math.max(1, data.papers.length - 1) }, (_, i) => [i + 2, i + 2])
    };
    for (const [field, select] of Object.entries(view.fields)) {
      const selected = select.value;
      select.replaceChildren(...sets[field].map(([value, label]) => new Option(label, value)));
      if (sets[field].some(([value]) => String(value) === selected)) select.value = selected;
      select.disabled = data.papers.length === 0;
    }
  }

  function filteredPapers(view) {
    const from = Number(view.fields.from.value) || -Infinity;
    const to = Number(view.fields.to.value) || Infinity;
    const topic = view.fields.topic.value;
    return data.papers.filter(paper => paper.year >= from && paper.year <= to &&
      (!topic || (topic === "untagged" ? !paper.topics.length : paper.topics.includes(Number(topic)))));
  }

  function countryLabel(code) {
    return new Intl.DisplayNames([t("en", "pt-BR")], { type: "region" }).of(code);
  }

  function addEvidence(entry, paper, coauthor, affiliations) {
    if (!entry.works.has(paper.doi)) entry.works.set(paper.doi, { paper, people: new Map() });
    entry.works.get(paper.doi).people.set(coauthor.id, { name: coauthor.name, affiliations });
  }

  function collect(view) {
    const entries = new Map();
    if (view.national) {
      for (const mentor of mentees) entries.set(mentor.id || mentor.name, {
        id: mentor.id || mentor.name, name: mentor.name, mentor, works: new Map(), brazil: new Set()
      });
    }
    for (const paper of filteredPapers(view)) {
      for (const person of paper.coauthors) {
        if (view.national) {
          const domestic = person.affiliations.filter(([code]) => code === "BR");
          const entry = entries.get(person.id);
          if (!domestic.length && !entry?.mentor) continue;
          const personEntry = entry || { id: person.id, name: person.name, works: new Map(), brazil: new Set() };
          if (domestic.length) personEntry.brazil.add(paper.doi);
          addEvidence(personEntry, paper, person, entry?.mentor ? person.affiliations : domestic);
          entries.set(person.id, personEntry);
        } else {
          const countries = new Set(person.affiliations.map(([code]) => code));
          countries.delete("BR");
          for (const code of countries) {
            const entry = entries.get(code) || { id: code, name: countryLabel(code), works: new Map() };
            addEvidence(entry, paper, person, person.affiliations.filter(([country]) => country === code));
            entries.set(code, entry);
          }
        }
      }
    }
    return [...entries.values()].filter(entry =>
      !view.national || entry.mentor || entry.brazil.size >= Number(view.fields.minimum.value)
    ).sort((a, b) => b.works.size - a.works.size || a.name.localeCompare(b.name, t("en", "pt-BR")));
  }

  function workCount(entry, view) {
    return view.national ? `${entry.brazil.size} ${t("with Brazilian affiliation", "com afiliação brasileira")}`
      : count(entry.works.size);
  }

  function drawMarker(svg, view, entry, x, y, radius) {
    const chosen = entry.id === view.selected ? " selected" : "";
    shape(svg, "circle", { cx: x, cy: y, r: radius, class: `marker${entry.mentor ? " mentee" : ""}${chosen}` });
    const hit = shape(svg, "circle", { cx: x, cy: y, r: Math.max(radius + 2, 11), class: "hit" });
    shape(hit, "title", {}).textContent = `${entry.name} · ${workCount(entry, view)}`;
    hit.addEventListener("click", () => {
      choose(view, entry.id);
      for (const button of view.choices.children) {
        if (button.dataset.entry === entry.id) {
          button.focus({ preventScroll: true });
          button.scrollIntoView({ block: "nearest" });
          break;
        }
      }
    });
  }

  function draw(view) {
    view.graphic.replaceChildren();
    if (!view.national && !map) return;
    const svg = shape(view.graphic, "svg", { viewBox: view.national ? "0 0 640 320" : "0 0 720 300",
      "aria-hidden": "true", focusable: "false" });
    if (view.national) drawNetwork(svg, view);
    else drawMap(svg, view);
  }

  function drawNetwork(svg, view) {
    const cx = 320;
    const cy = 160;
    const entries = [...view.entries.values()];
    const positions = entries.map((entry, index) => {
      const angle = -Math.PI / 2 + 2 * Math.PI * index / entries.length;
      return { entry, x: cx + 269 * Math.cos(angle), y: cy + 129 * Math.sin(angle) };
    });
    for (const { entry, x, y } of positions) {
      if (entry.mentor) shape(svg, "line", { x1: cx, y1: cy, x2: x, y2: y, class: "connection mentor-line" });
      if (entry.brazil.size >= Number(view.fields.minimum.value)) {
        shape(svg, "line", { x1: cx, y1: cy + (entry.mentor ? 6 : 0), x2: x, y2: y,
          class: "connection", "stroke-width": Math.min(4, .8 + entry.brazil.size * .22) });
      }
    }
    for (const { entry, x, y } of positions) {
      drawMarker(svg, view, entry, x, y, Math.min(10, 4 + Math.sqrt(entry.brazil.size)));
    }
    shape(svg, "circle", { cx, cy, r: 20, class: "marker" });
    shape(svg, "text", { x: cx, y: cy + 38, "text-anchor": "middle" }).textContent = "Filipe C. D. A. Lima";
  }

  function drawMap(svg, view) {
    shape(svg, "path", { d: map.outline, class: "land" });
    const [sx, sy] = map.origin;
    const positions = [...view.entries.values()].filter(entry => map.points[entry.id]);
    for (const entry of positions) {
      const [x, y] = map.points[entry.id];
      shape(svg, "path", { d: `M${sx},${sy} Q${(sx + x) / 2},${Math.min(sy, y) - 22} ${x},${y}`,
        class: "connection", "stroke-width": Math.min(4, .8 + entry.works.size * .25) });
    }
    for (const entry of positions) {
      const [x, y] = map.points[entry.id];
      drawMarker(svg, view, entry, x, y, Math.min(13, 4 + 1.8 * Math.sqrt(entry.works.size)));
    }
    shape(svg, "circle", { cx: sx, cy: sy, r: 5, class: "marker selected" });
    shape(svg, "text", { x: sx + 9, y: sy + 15 }).textContent = "Matão · IFSP";
  }

  function details(view) {
    const entry = view.entries.get(view.selected);
    const target = view.evidence;
    target.replaceChildren();
    if (!entry) {
      target.append(element("p", view.entries.size
        ? t("Select a person or country below the graphic.", "Selecione uma pessoa ou um país abaixo do gráfico.")
        : t("No collaboration evidence for these filters.", "Nenhuma evidência de colaboração para estes filtros.")));
      return;
    }
    target.append(element("h4", entry.name), element("p", count(entry.works.size)));
    if (view.national) {
      target.append(element("p", workCount(entry, view)));
      if (entry.id.startsWith("https://openalex.org/A")) {
        const profile = element("a", "OpenAlex ↗");
        profile.href = entry.id;
        target.append(profile);
      }
    }
    if (entry.mentor) {
      const label = entry.mentor.coSupervision ? t("Undergraduate co-supervision", "Coorientação de IC") : mentorship();
      const evidence = entry.mentor.confirmedByFilipe
        ? element("span", t("Confirmed by Filipe.", "Confirmada por Filipe."))
        : element("a", t("KonoLab team record ↗", "Registro na equipe do KonoLab ↗"));
      if (evidence.tagName === "A") evidence.href = "#people";
      const note = element("p", `${label} · `);
      note.append(evidence);
      target.append(note);
      if (entry.mentor.graduatedAndLeftYear) {
        const year = entry.mentor.graduatedAndLeftYear;
        target.append(element("p", t(
          `Former undergraduate research mentee. Graduated and left the group in ${year}.`,
          `Ex-aluna de iniciação científica. Formou-se e deixou o grupo em ${year}.`
        )));
      }
    }

    if (!entry.works.size) {
      target.append(element("p", t("No matched joint works in this selection.",
        "Nenhum trabalho em conjunto identificado nesta seleção.")));
      return;
    }
    const list = element("ul");
    const people = new Map();
    for (const { paper, people: authors } of entry.works.values()) {
      const link = element("a", paper.title);
      link.href = `https://doi.org/${encodeURI(paper.doi)}`;
      const row = element("li", `${paper.year} · `);
      row.append(link);
      const labels = paper.topics.map(topic => t(data.topics[topic].ariaEn, data.topics[topic].ariaPt));
      if (labels.length) row.append(element("small", labels.join(" · ")));
      for (const [id, person] of authors) {
        const institutions = person.affiliations.map(([code, name]) =>
          name ? `${name} (${countryLabel(code)})` : countryLabel(code));
        if (!people.has(id)) people.set(id, { name: person.name, institutions: new Set() });
        for (const institution of institutions) people.get(id).institutions.add(institution);
        row.append(element("small", `${person.name} · ${institutions.join("; ") ||
          t("Affiliation unavailable", "Afiliação indisponível")}`));
      }
      list.append(row);
    }
    if (!view.national) {
      const collaborators = element("ul");
      for (const person of people.values()) {
        const row = element("li", person.name);
        row.append(element("small", [...person.institutions].join("; ")));
        collaborators.append(row);
      }
      target.append(element("h4", t("Coauthors and affiliations", "Coautores e afiliações")), collaborators);
    }
    target.append(element("h4", t("Joint publications", "Publicações em conjunto")), list);
  }

  function choose(view, id) {
    view.selected = id;
    for (const button of view.choices.children) {
      button.setAttribute("aria-pressed", String(button.dataset.entry === id));
    }
    draw(view);
    details(view);
  }

  function render(view) {
    const entries = collect(view);
    view.entries = new Map(entries.map(entry => [entry.id, entry]));
    if (!view.entries.has(view.selected)) view.selected = null;
    view.choices.replaceChildren(...entries.map(entry => {
      const role = entry.mentor?.graduatedAndLeftYear ? formerMentee() : mentorship();
      const label = entry.mentor ? `${entry.name} · ${role}` : `${entry.name} · ${workCount(entry, view)}`;
      const button = element("button", label);
      button.type = "button";
      button.dataset.entry = entry.id;
      button.setAttribute("aria-controls", view.evidence.id);
      button.addEventListener("click", () => choose(view, entry.id));
      return button;
    }));
    const date = data.timestamp ? new Intl.DateTimeFormat(t("en-GB", "pt-BR"), {
      dateStyle: "medium", timeZone: "UTC"
    }).format(new Date(data.timestamp)) : "";
    const source = date ? `OpenAlex · ${date}${data.source === "openalex-snapshot" ?
      t(" (snapshot)", " (cópia arquivada)") : ""}` : t("OpenAlex collaboration data unavailable", "Dados de colaboração do OpenAlex indisponíveis");
    const total = view.national ? t(`${entries.length} people · ${mentees.length} mentees listed`,
      `${entries.length} pessoas · ${mentees.length} orientações registradas`) :
      t(`${entries.length} partner countries`, `${entries.length} países parceiros`);
    const mapNote = !view.national && (!map || entries.some(entry => !map.points[entry.id]))
      ? t(" · All countries are listed below", " · Todos os países estão na lista abaixo") : "";
    view.status.textContent = `${total} · ${source}${mapNote}`;
    choose(view, view.selected);
  }

  async function loadMap() {
    if (mapRequested) return;
    mapRequested = true;
    try {
      const response = await fetch("./collaboration-map.json");
      if (!response.ok) throw new Error("Map unavailable");
      map = await response.json();
      render(global);
    } catch (_) {
      // Country buttons and evidence remain usable when the map is unavailable.
    }
  }

  for (const view of views) {
    for (const select of Object.values(view.fields)) select.addEventListener("change", () => render(view));
  }
  function refresh() {
    for (const view of views) {
      options(view);
      render(view);
    }
  }
  window.addEventListener("konolab:language", refresh);
  window.addEventListener("konolab:collaboration-data", event => {
    data = event.detail;
    refresh();
    if (data.papers.length) loadMap();
  });
  refresh();
})();
