/* Bridges the research page with its self-contained Redox visual modules. */
(() => {
  const frame = document.getElementById('redox-visual-frame');
  const target = document.getElementById('redox-concepts');
  if (!frame || !target) return;

  const origin = window.location.origin;
  const buttons = Array.from(document.querySelectorAll('[data-redox-target]'));
  let selected = null;
  const language = () => document.documentElement.lang.toLowerCase().startsWith('pt') ? 'pt' : 'en';

  function send(type, data = {}) {
    frame.contentWindow?.postMessage({ type, ...data }, origin);
  }

  function synchronize() {
    send('konolab:language', { language: language() });
    if (selected !== null) send('konolab:redox:select', { index: selected });
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      selected = Number(button.dataset.redoxTarget);
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      send('konolab:redox:select', { index: selected });
      frame.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
    });
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'redox-visual-frame');
  });

  window.addEventListener('konolab:language', synchronize);
  frame.addEventListener('load', synchronize);
  window.addEventListener('message', (event) => {
    if (event.origin !== origin || event.source !== frame.contentWindow || !event.data) return;
    if (event.data.type === 'konolab:redox:height') {
      const height = Number(event.data.height);
      if (Number.isFinite(height)) frame.style.height = `${Math.max(450, Math.min(2600, height))}px`;
    }
    if (event.data.type === 'konolab:redox:ready') synchronize();
  });
})();
