(() => {
  const routes = new Set(["home", "about", "founder", "research", "people", "publications", "infrastructure", "contact"]);
  const pages = [...document.querySelectorAll("[data-page]")];
  const navigation = [...document.querySelectorAll("[data-nav]")];
  const languageButtons = { pt: document.querySelector("#lang-pt"), en: document.querySelector("#lang-en") };
  const mobileNav = document.querySelector("#mobile-nav");
  const menuToggle = document.querySelector("#menu-toggle");

  function readLanguage() {
    let saved;
    try { saved = window.localStorage.getItem("konolab-language"); } catch (_) {}
    return saved === "pt" || saved === "en" ? saved : (navigator.language || "en").toLowerCase().startsWith("pt") ? "pt" : "en";
  }

  function setLanguage(language) {
    document.documentElement.lang = language === "pt" ? "pt-BR" : "en";
    document.querySelectorAll("[data-en][data-pt]").forEach(element => {
      element.textContent = element.dataset[language];
    });
    Object.entries(languageButtons).forEach(([key, element]) => {
      element.setAttribute("aria-pressed", String(key === language));
    });
    menuToggle.setAttribute("aria-label", language === "pt" ? "Abrir menu" : "Open menu");
    const logo = document.querySelector("#hero-title img");
    logo.alt = language === "pt" ? "Logotipo do KonoLab, Laboratório de Observação Numérica Orientada ao Conhecimento" : "KonoLab logo, Knowledge-Oriented Numerical Observation Laboratory";
    try { window.localStorage.setItem("konolab-language", language); } catch (_) {}
    updatePageTitle();
    window.dispatchEvent(new CustomEvent("konolab:language", { detail: { language } }));
  }

  function updatePageTitle() {
    const requested = (window.location.hash || "#home").slice(1).toLowerCase();
    const route = routes.has(requested) ? requested : "home";
    const portuguese = document.documentElement.lang === "pt-BR";
    if (route === "home") document.title = "KonoLab | Knowledge-Oriented Numerical Observation Laboratory";
    else if (route === "about") document.title = "KonoLab | " + (portuguese ? "O KonoLab" : "About KonoLab");
    else if (route === "founder") document.title = "KonoLab | " + (portuguese ? "Filipe · Trajetória científica" : "Filipe · Scientific journey");
    else document.title = "KonoLab | " + route.charAt(0).toUpperCase() + route.slice(1);
  }

  function closeMenu() {
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
  }

  function activateRoute() {
    const requested = (window.location.hash || "#home").slice(1).toLowerCase();
    const route = routes.has(requested) ? requested : "home";
    pages.forEach(page => {
      const active = page.dataset.page === route;
      page.hidden = !active;
      page.classList.toggle("is-active", active);
    });
    navigation.forEach(link => {
      const active = link.dataset.nav === route || (route === "founder" && link.dataset.nav === "about");
      link.classList.toggle("active", active);
      if (active && route !== "founder") link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    closeMenu();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    updatePageTitle();
  }

  languageButtons.pt.addEventListener("click", () => setLanguage("pt"));
  languageButtons.en.addEventListener("click", () => setLanguage("en"));
  menuToggle.addEventListener("click", () => {
    const opening = mobileNav.hidden;
    mobileNav.hidden = !opening;
    menuToggle.setAttribute("aria-expanded", String(opening));
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  window.addEventListener("hashchange", activateRoute);
  setLanguage(readLanguage());
  activateRoute();

  // Biographical milestones enter one by one as they become visible.
  // The content remains immediately visible without IntersectionObserver or
  // when the visitor requests reduced motion.
  const journey = document.querySelector(".bio-journey");
  const milestones = [...document.querySelectorAll(".bio-timeline .bio-moment")];
  if (journey && milestones.length && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    journey.classList.add("has-motion");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    milestones.forEach(moment => observer.observe(moment));
  }
})();
