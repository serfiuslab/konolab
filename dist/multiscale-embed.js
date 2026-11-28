/* KonoLab — green line: hosted scientific cases synchronized with the bilingual research page. */
(() => {
  const section = document.getElementById('multiscale-cases');
  if (!section) return;

  const origin = window.location.origin;
  const cases = Object.fromEntries(['advanced', 'endo', 'transport'].map(name => [
    name,
    {
      tab: document.getElementById('multi-case-' + name + '-tab'),
      panel: document.getElementById('multi-case-' + name + '-panel'),
      frame: document.getElementById('multi-case-' + name + '-frame'),
      stepCount: name === 'advanced' ? 6 : 5,
      target: null
    }
  ]));

  const topicButtons = [...document.querySelectorAll('[data-multi-case][data-multi-step]')];
  let current = 'advanced';

  const getLanguage = () => document.documentElement.lang.toLowerCase().startsWith('pt') ? 'pt' : 'en';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function post(frame, payload) {
    if (frame.hasAttribute('src')) frame.contentWindow?.postMessage(payload, origin);
  }

  function sync(name) {
    const item = cases[name];
    post(item.frame, { type: 'konolab:language', language: getLanguage() });
    if (item.target !== null) post(item.frame, { type: 'konolab:multi:select', index: item.target });
  }

  function activate(name, step = null, scroll = false) {
    if (!cases[name]) return;
    current = name;
    const chosen = cases[name];
    if (Number.isInteger(step) && step >= 0 && step < chosen.stepCount) chosen.target = step;

    Object.entries(cases).forEach(([key, item]) => {
      const active = key === name;
      item.panel.hidden = !active;
      item.tab.setAttribute('aria-selected', String(active));
      item.tab.tabIndex = active ? 0 : -1;
    });

    if (!chosen.frame.hasAttribute('src') && chosen.frame.dataset.src) chosen.frame.src = chosen.frame.dataset.src;
    sync(name);
    if (scroll) section.querySelector('.multiscale-case-tabs').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  Object.entries(cases).forEach(([name, item]) => {
    item.tab.addEventListener('click', () => activate(name));
    item.frame.addEventListener('load', () => sync(name));
  });

  topicButtons.forEach(button => {
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'multiscale-cases');
    button.addEventListener('click', () => {
      topicButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      activate(button.dataset.multiCase, Number(button.dataset.multiStep), true);
    });
  });

  section.querySelector('.multiscale-case-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const names = Object.keys(cases);
    const position = names.indexOf(current);
    const next = event.key === 'Home' ? 0 :
      event.key === 'End' ? names.length - 1 :
      (position + (event.key === 'ArrowRight' ? 1 : -1) + names.length) % names.length;
    activate(names[next]);
    cases[names[next]].tab.focus();
  });

  window.addEventListener('konolab:language', () => Object.keys(cases).forEach(sync));
  window.addEventListener('message', event => {
    if (event.origin !== origin || !event.data || typeof event.data !== 'object') return;
    const entry = Object.entries(cases).find(([, item]) => event.source === item.frame.contentWindow);
    if (!entry) return;
    const [name, item] = entry;
    if (event.data.type === 'konolab:multi:ready') sync(name);
    if (event.data.type === 'konolab:multi:height') {
      const height = Number(event.data.height);
      if (Number.isFinite(height) && height > 0) item.frame.style.height = Math.max(540, Math.min(2700, Math.ceil(height))) + 'px';
    }
  });

  activate(current);
})();
