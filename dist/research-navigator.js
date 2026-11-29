/* Progressive navigation for the four KonoLab research directions.
   Scientific modules remain intact; only their presentation is grouped. */
(() => {
  const page = document.querySelector('[data-page="research"]');
  const chooser = document.getElementById('research-chooser');
  const overview = page?.querySelector('.detail-list');
  if (!page || !chooser || !overview) return;

  const directions = [
    { key: 'redox', row: 'research-redox', panel: 'redox-concepts', labelPt: 'Redox molecular', labelEn: 'Molecular redox' },
    { key: 'active', row: 'research-active-sites', panel: 'active-site-cases', labelPt: 'Sítios enzimáticos', labelEn: 'Enzymatic active sites' },
    { key: 'multi', row: 'research-multiscale', panel: 'multiscale-cases', labelPt: 'Modelagem multiescala', labelEn: 'Multiscale modeling' },
    { key: 'electrodes', row: 'research-electrodes', panel: 'electrodes-cases', labelPt: 'Eletrodos e superfícies', labelEn: 'Electrodes and surfaces' }
  ];

  if (!directions.every(item => document.getElementById(item.row) && document.getElementById(item.panel))) return;
  const cards = [...chooser.querySelectorAll('[data-research-axis]')];
  const pt = () => document.documentElement.lang.toLowerCase().startsWith('pt');
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeKey = 'redox';

  for (const item of directions) {
    const panel = document.getElementById(item.panel);
    const host = panel.querySelector('.shell');
    const row = document.getElementById(item.row);
    if (!host) return;

    panel.dataset.researchView = item.key;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `research-nav-${item.key === 'active' ? 'active' : item.key === 'multi' ? 'multi' : item.key === 'electrodes' ? 'electrodes' : 'redox'}`);
    panel.setAttribute('tabindex', '-1');

    const toolbar = document.createElement('div');
    toolbar.className = 'research-line-toolbar';
    toolbar.innerHTML = `<span class="research-line-current"></span><nav class="research-quick-nav" aria-label="Linhas de pesquisa">${directions.map((direction, i) => `<button type="button" data-quick-axis="${direction.key}" aria-label="${String(i + 1).padStart(2, '0')} · ${direction.labelPt}"><span>${String(i + 1).padStart(2, '0')}</span><span class="research-quick-name">${direction.key === 'redox' ? 'Redox' : direction.key === 'active' ? 'Sítios' : direction.key === 'multi' ? 'Modelagem' : 'Eletrodos'}</span></button>`).join('')}</nav><button type="button" class="research-return-button" data-en="See all four directions" data-pt="Ver as quatro linhas">See all four directions</button>`;
    toolbar.querySelector('.research-return-button').addEventListener('click', () => {
      chooser.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      const selected = chooser.querySelector('[aria-selected="true"]');
      if (selected) selected.focus({ preventScroll: true });
    });
    toolbar.querySelectorAll('[data-quick-axis]').forEach(button => button.addEventListener('click', () => {
      activate(button.dataset.quickAxis, { scroll: true, updateUrl: true });
    }));
    toolbar.dataset.axisTitlePt = item.labelPt;
    toolbar.dataset.axisTitleEn = item.labelEn;

    const footer = document.createElement('div');
    footer.className = 'research-line-footer';
    footer.innerHTML = `<span data-en="KEEP EXPLORING" data-pt="CONTINUE EXPLORANDO">KEEP EXPLORING</span><button type="button" data-en="Choose another research direction" data-pt="Escolher outra linha de pesquisa">Choose another research direction</button>`;
    footer.querySelector('button').addEventListener('click', () => {
      chooser.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      chooser.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    });

    host.prepend(toolbar, row);
    host.append(footer);
  }

  // Without JavaScript, the original four introductions and four modules
  // remain sequentially available. Only hide that layout after moving content.
  overview.hidden = true;
  chooser.hidden = false;

  // Two-level mobile navigation for the yellow, green, and blue research directions:
  // one native case selector, then guided Previous / Next controls in the atlas.
  // The original tab lists remain operative for desktop and for the existing
  // scientific embed controllers; this layer never duplicates their state.
  const casePickers = [
    { tabs: '.active-case-tabs', id: 'active-case-mobile-select' },
    { tabs: '.multiscale-case-tabs', id: 'multiscale-case-mobile-select' },
    { tabs: '.electrodes-tabs', id: 'electrodes-case-mobile-select' }
  ].map(({tabs, id}) => {
    const group = page.querySelector(tabs);
    if (!group) return null;
    const buttons = [...group.querySelectorAll('[role="tab"]')];
    const picker = document.createElement('div');
    picker.className = 'research-case-compact';
    picker.innerHTML = `<label for="${id}"></label><div class="research-case-compact-row"><select id="${id}"></select><span class="research-case-position" aria-hidden="true"></span></div>`;
    group.before(picker);
    const select = picker.querySelector('select');
    buttons.forEach((button, index) => {
      const option = document.createElement('option');
      option.value = button.id;
      option.textContent = `${String(index + 1).padStart(2, '0')} · ${button.querySelector('strong')?.textContent?.trim() || button.textContent.trim()}`;
      select.append(option);
    });
    const sync = () => {
      const index = Math.max(0, buttons.findIndex(button => button.getAttribute('aria-selected') === 'true'));
      select.value = buttons[index].id;
      picker.querySelector('.research-case-position').textContent = `${index + 1} / ${buttons.length}`;
    };
    select.addEventListener('change', () => {
      const chosen = buttons.find(button => button.id === select.value);
      chosen?.click();
      sync();
    });
    const observer = new MutationObserver(sync);
    buttons.forEach(button => observer.observe(button, {attributes:true, attributeFilter:['aria-selected']}));
    sync();
    return {picker, buttons, select, sync};
  }).filter(Boolean);

  function translateCasePickers() {
    casePickers.forEach(({picker, buttons, select, sync}) => {
      const label = pt() ? 'ESCOLHA O ESTUDO DE CASO' : 'CHOOSE A CASE STUDY';
      picker.querySelector('label').textContent = label;
      select.setAttribute('aria-label', pt() ? 'Estudo de caso' : 'Case study');
      buttons.forEach((button, index) => {
        const heading = button.querySelector('strong');
        select.options[index].textContent = `${String(index + 1).padStart(2, '0')} · ${heading?.textContent?.trim() || button.textContent.trim()}`;
      });
      sync();
    });
  }

  function translateControls() {
    chooser.querySelector('.research-axis-grid').setAttribute('aria-label', pt() ? 'Linhas de pesquisa' : 'Research directions');
    page.querySelectorAll('.research-line-toolbar, .research-line-footer').forEach(wrapper => {
      wrapper.querySelectorAll('[data-en][data-pt]').forEach(node => {
        node.textContent = node.dataset[pt() ? 'pt' : 'en'];
      });
      if (wrapper.classList.contains('research-line-toolbar')) {
        const label = wrapper.dataset[pt() ? 'axisTitlePt' : 'axisTitleEn'];
        const index = directions.findIndex(item => item.labelPt === wrapper.dataset.axisTitlePt) + 1;
        wrapper.querySelector('.research-line-current').textContent = `${String(index).padStart(2, '0')} / ${label}`;
        wrapper.querySelector('.research-quick-nav').setAttribute('aria-label', pt() ? 'Alternar linha de pesquisa' : 'Switch research direction');
        wrapper.querySelectorAll('[data-quick-axis]').forEach(button => {
          const direction = directions.find(item => item.key === button.dataset.quickAxis);
          const name = pt() ? ({redox:'Redox', active:'Sítios', multi:'Modelagem', electrodes:'Eletrodos'})[direction.key] : ({redox:'Redox', active:'Enzymes', multi:'Modeling', electrodes:'Electrodes'})[direction.key];
          button.querySelector('.research-quick-name').textContent = name;
          button.setAttribute('aria-label', `${String(directions.indexOf(direction) + 1).padStart(2, '0')} · ${pt() ? direction.labelPt : direction.labelEn}`);
        });
      }
    });
    translateCasePickers();
  }

  function activate(key, { scroll = false, updateUrl = false } = {}) {
    const selected = directions.find(item => item.key === key) || directions[0];
    activeKey = selected.key;
    cards.forEach(card => {
      const active = card.dataset.researchAxis === activeKey;
      card.setAttribute('aria-selected', String(active));
      card.tabIndex = active ? 0 : -1;
      card.classList.toggle('is-selected', active);
    });
    directions.forEach(item => { document.getElementById(item.panel).hidden = item.key !== activeKey; });
    page.querySelectorAll('[data-quick-axis]').forEach(button => {
      const selected = button.dataset.quickAxis === activeKey;
      button.classList.toggle('is-current', selected);
      if (selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });

    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('line', activeKey);
      window.history.replaceState(window.history.state, '', url);
    }
    if (scroll && !page.hidden) {
      document.getElementById(selected.panel).querySelector('.research-line-toolbar').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  cards.forEach((card, index) => {
    card.addEventListener('click', () => activate(card.dataset.researchAxis, { scroll: true, updateUrl: true }));
    card.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % cards.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + cards.length - 1) % cards.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = cards.length - 1;
      else return;
      event.preventDefault();
      activate(cards[next].dataset.researchAxis, { updateUrl: true });
      cards[next].focus();
    });
  });

  // Every home card carries a shareable ?line=...#research URL.
  // Keep the selected direction in sync and bring its content into view after
  // the main router finishes the route change.
  function jumpToLine(key) {
    const direction = directions.find(item => item.key === key);
    const toolbar = direction && document.getElementById(direction.panel)?.querySelector('.research-line-toolbar');
    toolbar?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  let pendingHomeJump = null;
  const homeCards = [...document.querySelectorAll('.home-research .research-card')];
  homeCards.forEach((link, index) => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const item = directions[index];
    if (!item) return;
    pendingHomeJump = item.key;
    activate(item.key, { updateUrl: true });
  }));
  window.addEventListener('hashchange', () => {
    const target = pendingHomeJump;
    pendingHomeJump = null;
    if (target && window.location.hash.toLowerCase() === '#research') {
      requestAnimationFrame(() => jumpToLine(target));
    }
  });
  document.addEventListener('click', event => {
    const tag = event.target.closest('a.pub-research-tag');
    if (!tag) return;
    const number = Number((tag.className.match(/\bline-(\d)\b/) || [])[1]);
    if (directions[number - 1]) activate(directions[number - 1].key, { updateUrl: true, scroll: !page.hidden });
  });

  window.addEventListener('konolab:language', translateControls);
  translateControls();
  const initialLine = new URLSearchParams(window.location.search).get('line');
  activate(initialLine || 'redox');
  if (initialLine && window.location.hash.toLowerCase() === '#research') {
    requestAnimationFrame(() => jumpToLine(activeKey));
  }
})();
