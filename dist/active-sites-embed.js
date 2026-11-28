/* KonoLab: connects the research line's enzyme modules to the main bilingual site. */
(() => {
  const section = document.getElementById('active-site-cases');
  if (!section) return;

  const origin = window.location.origin;
  const cases = {
    endo: {
      tab: document.getElementById('active-case-endo-tab'),
      panel: document.getElementById('active-case-endo-panel'),
      frame: document.getElementById('active-case-endo-frame')
    },
    bod: {
      tab: document.getElementById('active-case-bod-tab'),
      panel: document.getElementById('active-case-bod-panel'),
      frame: document.getElementById('active-case-bod-frame')
    }
  };
  const conceptButtons = [...document.querySelectorAll('[data-active-case][data-active-step]')];
  const getLanguage = () => document.documentElement.lang.toLowerCase().startsWith('pt') ? 'pt' : 'en';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeCase = 'endo';
  const targetStep = { endo: null, bod: null };

  function post(frame, message) {
    if (frame.hasAttribute('src')) frame.contentWindow?.postMessage(message, origin);
  }

  function synchronize(name) {
    const frame = cases[name].frame;
    post(frame, { type: 'konolab:language', language: getLanguage() });
    if (targetStep[name] !== null) post(frame, { type: 'konolab:active:select', index: targetStep[name] });
  }

  function activate(name, index = null, scroll = false) {
    if (!cases[name]) return;
    activeCase = name;
    if (Number.isInteger(index) && index >= 0 && index <= 4) targetStep[name] = index;

    Object.entries(cases).forEach(([caseName, item]) => {
      const active = caseName === name;
      item.panel.hidden = !active;
      item.tab.setAttribute('aria-selected', String(active));
      item.tab.tabIndex = active ? 0 : -1;
    });

    const frame = cases[name].frame;
    if (!frame.hasAttribute('src') && frame.dataset.src) frame.src = frame.dataset.src;
    synchronize(name);

    if (scroll) {
      section.querySelector('.active-case-tabs').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  Object.entries(cases).forEach(([name, { tab, frame }]) => {
    tab.addEventListener('click', () => activate(name));
    frame.addEventListener('load', () => synchronize(name));
  });

  conceptButtons.forEach(button => {
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'active-site-cases');
    button.addEventListener('click', () => {
      const name = button.dataset.activeCase;
      const step = Number(button.dataset.activeStep);
      conceptButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      activate(name, step, true);
    });
  });

  section.querySelector('.active-case-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' || event.key === 'ArrowLeft' ? 'endo' : 'bod';
    activate(next);
    cases[next].tab.focus();
  });

  window.addEventListener('konolab:language', () => {
    Object.keys(cases).forEach(synchronize);
  });

  window.addEventListener('message', event => {
    if (event.origin !== origin || !event.data || typeof event.data !== 'object') return;
    const match = Object.entries(cases).find(([, item]) => event.source === item.frame.contentWindow);
    if (!match) return;
    const [name, item] = match;
    if (event.data.type === 'konolab:active:ready') synchronize(name);
    if (event.data.type === 'konolab:active:height') {
      const size = Number(event.data.height);
      if (Number.isFinite(size)) item.frame.style.height = Math.max(450, Math.min(3200, Math.ceil(size))) + 'px';
    }
  });

  activate(activeCase);
})();
