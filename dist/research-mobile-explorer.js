/* Mobile presentation layer for the six existing scientific atlases.
   Moves the original condition controls near the figure; the scientific
   renderers, state and copy are deliberately left untouched. */
(() => {
  if (!new URLSearchParams(location.search).has('embed')) return;

  const configs = {
    'redox-visuals.html': { figure: '.visual', details: '.readout', title: '#title', count: '#counter', steps: '#steps', choices: ['#steps'] },
    'active-endonuclease.html': { figure: '.visual', details: '.readout', title: '#title', count: '#sceneNumber', steps: '#tabs', prev: '#back', next: '#next', choices: ['#widget'] },
    'active-bod-qmmm.html': { figure: '.visual', details: '.readout', title: '#title', count: '#sceneNumber', steps: '#tabs', prev: '#back', next: '#next', choices: ['#widget'] },
    'multiscale-advanced-materials.html': { figure: '.art-area', details: '.details', title: '#detailTitle', count: '#figureCount', steps: '#steps', prev: '#prev', next: '#next', choices: ['.mode-label', '#modes', '#modeDescription'] },
    'multiscale-methods.html': { figure: '.visual', details: '.copy', title: '#title', count: '#visualNumber', steps: '#steps', prev: '#prev', next: '#next', choices: ['.focus-label', '#modes', '#modeDetail'] },
    'electrodes-cases.html': { figure: '.viewer', details: '.copy', title: '#copy-title', count: '#view-count', steps: '#chapters', prev: '#prev', next: '#next', choices: ['.focus-label', '.focus'] }
  };
  // Production hosting exposes clean routes (without the .html extension),
  // while the local managed preview serves the same modules as .html files.
  const route = location.pathname.split('/').pop();
  const config = configs[route.endsWith('.html') ? route : `${route}.html`];
  if (!config) return;
  if (/^(active-|multiscale-|electrodes-)/.test(route)) document.body.classList.add('research-guided-mobile');

  const figure = document.querySelector(config.figure);
  const readout = document.querySelector(config.details);
  const nav = document.querySelector(config.steps);
  if (!figure || !readout || !nav) return;
  const original = { prev: config.prev && document.querySelector(config.prev), next: config.next && document.querySelector(config.next) };
  const media = matchMedia('(max-width:700px)');
  const wrap = document.createElement('div');
  wrap.className = 'mobile-ux-details';
  readout.replaceWith(wrap);
  wrap.append(readout);

  const dock = document.createElement('div');
  dock.className = 'mobile-ux-dock';
  dock.innerHTML = '<div class="mobile-ux-heading"><span class="mobile-ux-count"></span><strong class="mobile-ux-title"></strong></div><div class="mobile-ux-buttons"><button type="button" class="mobile-ux-prev" aria-label="Etapa anterior">←</button><button type="button" class="mobile-ux-next" aria-label="Próxima etapa">→</button><button type="button" class="mobile-ux-explain" aria-expanded="false"></button></div>';
  if (document.body.classList.contains('research-guided-mobile')) {
    const track = document.createElement('div');
    track.className = 'mobile-ux-progress';
    track.setAttribute('aria-hidden', 'true');
    track.innerHTML = '<span></span>';
    dock.querySelector('.mobile-ux-heading').after(track);
  }
  const choices = document.createElement('div');
  choices.className = 'mobile-ux-choices';
  figure.after(dock, choices);

  const selectedNodes = config.choices.map(selector => document.querySelector(selector)).filter(Boolean);
  const anchors = selectedNodes.map(node => {
    const anchor = document.createComment('original location of interactive controls');
    node.before(anchor);
    return { node, anchor };
  });

  const pt = () => {
    const ptButton = document.querySelector('#pt, #lang-pt');
    return ptButton ? ptButton.getAttribute('aria-pressed') !== 'false' : !document.querySelector('#language') || document.documentElement.lang.toLowerCase().startsWith('pt');
  };
  const isExpanded = () => wrap.classList.contains('is-expanded');
  const explain = dock.querySelector('.mobile-ux-explain');
  const prev = dock.querySelector('.mobile-ux-prev');
  const next = dock.querySelector('.mobile-ux-next');

  function stepButtons() { return [...nav.querySelectorAll('button')]; }
  function currentIndex() {
    const buttons = stepButtons();
    let index = buttons.findIndex(button => button.getAttribute('aria-current') === 'step' || button.getAttribute('aria-selected') === 'true' || button.getAttribute('aria-pressed') === 'true' || button.classList.contains('active') || button.classList.contains('is-active'));
    if (index < 0) {
      const countText = document.querySelector(config.count)?.textContent || '';
      const number = Number(countText.match(/\d+/)?.[0]);
      index = Number.isFinite(number) ? number - 1 : 0;
    }
    return Math.min(Math.max(index, 0), Math.max(buttons.length - 1, 0));
  }

  function render() {
    const lang = pt();
    const number = currentIndex();
    const buttons = stepButtons();
    const rawCount = document.querySelector(config.count)?.textContent?.trim() || '';
    dock.querySelector('.mobile-ux-count').textContent = rawCount || `${String(number + 1).padStart(2, '0')} / ${buttons.length}`;
    dock.querySelector('.mobile-ux-title').textContent = document.querySelector(config.title)?.textContent?.trim() || (lang ? 'Exploração científica' : 'Scientific exploration');
    const track = dock.querySelector('.mobile-ux-progress > span');
    if (track) track.style.width = `${Math.round(100 * (number + 1) / Math.max(buttons.length, 1))}%`;
    prev.disabled = original.prev ? original.prev.disabled : number <= 0;
    next.disabled = original.next ? original.next.disabled : number >= buttons.length - 1;
    prev.textContent = lang ? '← Anterior' : '← Previous';
    next.textContent = lang ? 'Próxima →' : 'Next →';
    explain.textContent = isExpanded() ? (lang ? 'Ocultar texto −' : 'Hide text −') : (lang ? 'Entenda + ' : 'Explanation +');
    explain.setAttribute('aria-expanded', String(isExpanded()));
    explain.setAttribute('aria-label', lang ? 'Mostrar ou ocultar explicação científica' : 'Show or hide scientific explanation');
    choices.classList.toggle('is-empty', !choices.querySelector('button'));
  }

  function navigate(delta) {
    const originalButton = delta < 0 ? original.prev : original.next;
    if (originalButton) originalButton.click();
    else {
      const buttons = stepButtons();
      buttons[currentIndex() + delta]?.click();
    }
    requestAnimationFrame(render);
  }
  prev.addEventListener('click', () => navigate(-1));
  next.addEventListener('click', () => navigate(1));
  explain.addEventListener('click', () => {
    wrap.classList.toggle('is-expanded');
    render();
  });

  function reflow() {
    if (media.matches) anchors.forEach(({node}) => choices.append(node));
    else anchors.forEach(({node, anchor}) => anchor.after(node));
    render();
  }
  media.addEventListener('change', reflow);
  reflow();

  // Existing scripts replace step and option buttons during re-rendering;
  // watch only the small changing regions, never the dock itself.
  const observer = new MutationObserver(() => requestAnimationFrame(render));
  observer.observe(nav, {childList:true, attributes:true, subtree:true, attributeFilter:['aria-current','aria-selected','aria-pressed','class']});
  for (const selector of [config.title, config.count, config.prev, config.next]) {
    const node = selector && document.querySelector(selector);
    if (node) observer.observe(node, {childList:true, characterData:true, attributes:true, subtree:true, attributeFilter:['disabled']});
  }
  for (const {node} of anchors) observer.observe(node, {childList:true, subtree:true});
  document.addEventListener('click', event => {
    if (event.target.closest('button')) requestAnimationFrame(render);
  });
  window.addEventListener('konolab:language', render);
  render();
})();
