(() => {
  const $ = selector => document.querySelector(selector);
  if (location.protocol !== 'file:') {
    try {
      const saved = JSON.parse(cityData.read('catalog'));
      if (Array.isArray(saved)) projects = saved;
    } catch (error) { console.warn('Catalog cache unavailable', error); }
  }
  const { text, field, bind } = locale;
  const categoryName = name => text(name, Object.hasOwn(categoryNames, name) ? categoryNames[name] : name);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + id);
    svg.classList.add('icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }

  const canonical = $('link[rel="canonical"]').href;
  const domain = new URL(canonical).hostname;
  const dot = domain.indexOf('.');
  const pageTitle = () => `${domain} — ${text('Портфолио', 'Portfolio')}`;
  $('[data-name]').textContent = domain.slice(0, dot);
  $('.brand [data-domain]').append(domain.slice(0, dot), element('b', '', domain.slice(dot)));
  $('footer [data-domain]').textContent = domain;
  bind(() => {
    document.title = pageTitle();
  });
  $('#year').textContent = new Date().getFullYear();

  const menu = $('nav');
  const toggle = $('.hamburger');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  }
  toggle.onclick = () => setMenu(!menu.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  const gallery = $('.shelf');
  const layout = $('#layout');
  const indicators = $('.indicators');
  const prev = $('#prev'), next = $('#next');
  const filters = $('.filters');
  let filtered = projects;
  let lastStart = 0;
  let active = 0;
  let drag;
  let suppressClick = false;
  const cardWidth = () => (gallery.children[1]?.offsetLeft - gallery.firstElementChild?.offsetLeft) || gallery.clientWidth;

  function showPosition() {
    const position = Math.min(lastStart, Math.max(0, Math.round(gallery.scrollLeft / cardWidth())));
    if (position === active) return;
    active = position;
    Array.from(indicators.children).forEach((button, index) => {
      if (index === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    $('#gallery-status').textContent = filtered.length
      ? `${field(filtered[active], 'title')}, ${active + 1} ${text('из', 'of')} ${filtered.length}`
      : text('Нет проектов', 'No projects');
  }

  function goTo(index) {
    const position = (index + lastStart + 1) % (lastStart + 1);
    gallery.scrollTo({ left: position * cardWidth(), behavior: reduced.matches ? 'instant' : 'smooth' });
  }

  function measure() {
    const columns = Number(getComputedStyle(gallery).getPropertyValue('--cols'));
    lastStart = gallery.classList.contains('grid') ? 0 : Math.max(0, filtered.length - columns);
    $('.directions').hidden = indicators.hidden = !lastStart;
    indicators.replaceChildren();
    if (lastStart) {
      for (let i = 0; i <= lastStart; i++) {
        const dot = element('button');
        const title = field(filtered[i], 'title');
        dot.setAttribute('aria-label', text(`Показать с проекта «${title}»`, `Show projects starting with ${title}`));
        dot.onclick = () => goTo(i);
        indicators.append(dot);
      }
    }
    active = -1;
    showPosition();
  }
  prev.onclick = () => goTo(active - 1);
  next.onclick = () => goTo(active + 1);
  function updateLayoutButton() {
    const grid = gallery.classList.contains('grid');
    layout.title = grid ? text('Показать каруселью', 'Show carousel') : text('Показать сеткой', 'Show grid');
    layout.setAttribute('aria-label', layout.title);
    layout.querySelector('use').setAttribute('href', grid ? '#slides' : '#grid');
  }
  layout.onclick = () => {
    gallery.classList.toggle('grid');
    updateLayoutButton();
    gallery.scrollLeft = 0;
    measure();
  };
  gallery.addEventListener('scroll', showPosition, { passive: true });
  gallery.addEventListener('keydown', event => {
    if (!filtered.length || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    if (event.target === gallery) return goTo(active + delta);
    const count = filtered.length;
    const target = (Array.from(gallery.children).indexOf(event.target) + count + delta) % count;
    gallery.children[target].focus({ preventScroll: !gallery.classList.contains('grid') });
    goTo(Math.min(lastStart, target));
  });
  // Touch uses native momentum and scroll snap. Mouse drag starts after the click threshold.
  gallery.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !lastStart) return;
    drag = { start: event.clientX, offset: gallery.scrollLeft, index: active };
  });
  gallery.addEventListener('pointermove', event => {
    if (!drag || !event.buttons) return;
    const distance = drag.start - event.clientX;
    if (!suppressClick && Math.abs(distance) < 6) return;
    if (!suppressClick) {
      gallery.setPointerCapture(event.pointerId);
      gallery.classList.add('dragging');
      suppressClick = true;
    }
    gallery.scrollLeft = drag.offset + distance;
  });
  function finishDrag(event) {
    if (drag && suppressClick) {
      const distance = drag.start - event.clientX;
      const steps = Math.abs(distance) > 45 ? Math.sign(distance) * Math.max(1, Math.round(Math.abs(distance) / cardWidth())) : 0;
      gallery.classList.remove('dragging');
      goTo(Math.min(lastStart, Math.max(0, drag.index + steps)));
    }
    drag = null;
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  function cover(project) {
    const src = projectCover(project.slug, project.cover);
    if (src.startsWith('@')) return pixelCover(src);
    const img = element('img');
    img.alt = '';
    img.draggable = false;
    img.src = src;
    return img;
  }

  function updateCards() {
    filtered.forEach((project, i) => {
      const card = gallery.children[i];
      card.querySelector('strong').textContent = field(project, 'title');
      card.querySelector('.caption').textContent = field(project, 'caption');
      if (project.pinOrder) card.querySelector('.pin-star').setAttribute('aria-label', text('Закреплено автором', 'Pinned by the author'));
    });
    measure();
  }

  function selectCategory(category) {
    filtered = category ? projects.filter(p => p.category === category) : projects;
    for (const button of filters.children) {
      const key = button.dataset.category;
      button.hidden = !!key && !projects.some(project => project.category === key);
      button.setAttribute('aria-pressed', key === category);
    }
    $('#count').textContent = String(filtered.length).padStart(2, '0');
    gallery.replaceChildren();
    filtered.forEach((project, i) => {
      const card = element('button', 'card');
      const art = element('span', 'art');
      art.append(cover(project));
      if (project.pinOrder) {
        const star = element('span', 'pin-star');
        star.setAttribute('role', 'img');
        art.append(star);
      }
      const meta = element('span', 'meta');
      meta.append(element('strong'), icon('out'), element('span', 'caption'));
      card.append(art, meta);
      card.onclick = event => { if (!suppressClick || !event.detail) visitProject(project, filtered); };
      gallery.append(card);
      if (!reduced.matches) card.animate([{ opacity: .3, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 270, delay: Math.min(i, 2) * 40, easing: 'ease-out' });
    });
    gallery.scrollLeft = 0;
    updateCards();
  }
  for (const category of ['', 'Веб', 'Игры', 'Приложения']) {
    const button = element('button');
    bind(() => { button.textContent = category ? categoryName(category) : text('Все', 'All'); });
    button.dataset.category = category;
    button.onclick = () => selectCategory(category);
    filters.append(button);
  }
  bind(updateLayoutButton);
  bind(() => {
    if (filters.querySelector('[aria-pressed=true]')) updateCards();
    else selectCategory('');
  });
  new ResizeObserver(measure).observe(gallery);

  const dialog = $('dialog');
  const actions = $('.panel-actions');
  const feedback = $('#feedback');
  const art = $('.panel-art');
  const close = $('#close-panel');
  const releaseBox = $('.release-box');
  const releaseStatus = $('#release-status');
  const releaseList = $('#release-list');
  let releaseRequest = 0;
  let releaseView = null;
  const gitlabReleasesUrl = source => {
    try {
      const url = new URL(source);
      if (url.protocol !== 'https:' || !['gitlab.com', 'www.gitlab.com'].includes(url.hostname)) return null;
      const path = decodeURIComponent(url.pathname).split('/-/')[0].replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');
      if (path.split('/').length < 2) return null;
      return `${url.origin}/api/v4/projects/${encodeURIComponent(path)}/releases?order_by=released_at&sort=desc&per_page=20`;
    } catch { return null; }
  };
  const releaseAssetName = asset => {
    if (typeof asset.name === 'string' && asset.name.trim()) return asset.name.trim();
    try { return decodeURIComponent(new URL(asset.direct_asset_url || asset.url).pathname.split('/').pop() || ''); }
    catch { return ''; }
  };
  const releaseAssetAllowed = name => {
    const file = name.toLowerCase().split(/[?#]/, 1)[0];
    if (/(^|[^a-z0-9])(?:source|sources|source[-_]?code|src|sha(?:-?256|-?512)(?:sum|sums)?|checksums?|md5(?:sum|sums)?|signatures?)(?=$|[^a-z0-9])/i.test(file)) return false;
    return /\.(?:zip|exe|msi|msix|appx|appxbundle|msixbundle|dmg|pkg|deb|rpm|appimage|apk|aab|ipa|7z|rar|tar|tgz|tar\.(?:gz|xz|bz2|zst)|flatpak(?:ref)?|snap|run|bin|jar|iso)$/i.test(file);
  };
  const releaseDate = value => {
    const date = new Date(value);
    if (!value || Number.isNaN(date.valueOf())) return '';
    return date.toLocaleDateString(document.documentElement.lang === 'en' ? 'en-US' : 'ru-RU', { year:'numeric', month:'short', day:'numeric' });
  };
  function resetRelease() {
    releaseRequest += 1;
    releaseView = null;
    releaseBox.hidden = true;
    releaseStatus.textContent = '';
    releaseList.replaceChildren();
  }
  function releaseRow(release, index) {
    const row = element('details', 'release-row');
    row.name = 'versions';
    const summary = element('summary');
    const version = element('strong', '', release.tag_name);
    if (!index) version.append(element('small', '', text('Последняя', 'Latest')));
    summary.append(version, element('span', '', releaseDate(release.released_at)));
    const files = element('div', 'release-files');
    for (const asset of release.assets?.links || []) {
      const href = asset?.direct_asset_url || asset?.url;
      if (!URL.canParse(href) || new URL(href).protocol !== 'https:') continue;
      const name = releaseAssetName(asset);
      const fileName = decodeURIComponent(new URL(href).pathname.split('/').pop() || '');
      if (!name || !releaseAssetAllowed(name) && !releaseAssetAllowed(fileName)) continue;
      const link = element('a', 'release-asset', name);
      link.href = href;
      link.setAttribute('aria-label', `${text('Скачать', 'Download')} ${name} (${release.tag_name})`);
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      link.append(icon('save'));
      files.append(link);
    }
    if (!files.childElementCount) files.textContent = text('Нет подходящих файлов для скачивания.', 'No supported downloads in this version.');
    row.append(summary, files);
    return row;
  }
  function renderRelease() {
    if (!releaseView) return;
    const { state, releases = [] } = releaseView;
    releaseBox.hidden = false;
    releaseStatus.textContent = ({
      loading:text('Загружаем версии…', 'Loading versions…'),
      none:text('Публичных релизов пока нет.', 'No public releases yet.'),
      error:text('Не удалось загрузить версии. Откройте карточку ещё раз.', 'Could not load versions. Reopen the project to retry.'),
      ready:'',
    })[state];
    releaseList.replaceChildren(...releases.map(releaseRow));
  }
  bind(() => renderRelease());
  async function loadRelease(project) {
    const api = gitlabReleasesUrl(project.source);
    if (!api) return;
    const request = ++releaseRequest;
    releaseView = { state:'loading' };
    renderRelease();
    try {
      const releases = [];
      const signal = AbortSignal.timeout(12000);
      for (let page = 1; releases.length < 5; page++) {
        const response = await fetch(`${api}&page=${page}`, { cache:'no-store', signal });
        if (request !== releaseRequest) return;
        if (response.status === 404 && page === 1) break;
        if (!response.ok) throw Error(`GitLab ${response.status}`);
        const batch = await response.json();
        if (request !== releaseRequest) return;
        for (const release of batch) {
          if (release?.tag_name && !release.upcoming_release) releases.push(release);
          if (releases.length === 5) break;
        }
        if (batch.length < 20) break;
      }
      releaseView = { state:releases.length ? 'ready' : 'none', releases };
      renderRelease();
    } catch (error) {
      if (request !== releaseRequest) return;
      releaseView = { state:'error' };
      renderRelease();
      console.warn('GitLab release unavailable', error);
    }
  }
  function showPanel(kicker, title, description, tags = []) {
    art.replaceChildren();
    resetRelease();
    $('.kicker').hidden = !kicker;
    $('.kicker').textContent = kicker || '';
    $('#dialog-title').textContent = title;
    $('.description').textContent = description;
    $('.panel-text .tags').replaceChildren(...tags.map(text => element('span', '', text)));
    actions.replaceChildren();
    feedback.textContent = '';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }
  function addAction(text, fn, symbol, compact) {
    const control = element(typeof fn === 'string' ? 'a' : 'button', `button ${actions.children.length ? 'secondary' : 'primary'}`);
    control.append(element('span', 'action-label', text));
    if (compact) {
      control.setAttribute('aria-label', text);
      control.append(element('span', 'action-short', compact));
    }
    if (typeof fn === 'string') {
      control.href = fn;
      control.target = '_blank';
      control.rel = 'noopener noreferrer';
    } else control.onclick = fn;
    control.append(icon(symbol));
    actions.append(control);
  }
  const projectHash = p => '#project/' + encodeURIComponent(p.slug || p.title.trim().toLowerCase().replace(/\s+/g, '-'));
  let currentProject = null;
  const markLocation = () => {
    const active = currentProject ? '#projects' : location.hash || '#home';
    menu.querySelectorAll('a').forEach(a => {
      if (a.hash === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  function showProject(project, list) {
    currentProject = project;
    const title = field(project, 'title');
    document.title = `${title} — ${pageTitle()}`;
    showPanel(`${categoryName(project.category)} · ${project.year}`, title, field(project, 'description'), project.stack);
    art.append(cover(project));
    loadRelease(project);
    if (project.source) addAction(text('Исходный код', 'Source code'), project.source, 'out', text('Код', 'Code'));
    else if (project.url && project.slug === 'slimerush') addAction(text('Играть в браузере', 'Play in browser'), project.url, 'out', text('Играть', 'Play'));
    else if (project.url) addAction(text('Открыть проект', 'View project'), project.url, 'out', text('Открыть', 'View'));
    if (list.length > 1) {
      const following = list[(list.indexOf(project) + 1) % list.length];
      addAction(text('Следующий проект', 'Next project'), () => visitProject(following, list), 'arrow', text('Далее', 'Next'));
    }
    const link = canonical + projectHash(project);
    addAction(text('Скопировать ссылку', 'Copy link'), () => copyText(link, text('Ссылка скопирована', 'Link copied')), 'link', text('Ссылка', 'Copy link'));
    markLocation();
  }
  function visitProject(project, list) {
    // Keep one history entry per open dialog so Back dismisses the whole gallery tour.
    const method = currentProject ? 'replaceState' : 'pushState';
    history[method](currentProject ? history.state : { fromGallery: true }, '', projectHash(project));
    showProject(project, list);
  }
  function syncLocation() {
    const project = projects.find(p => projectHash(p) === location.hash);
    if (project) return showProject(project, projects);
    currentProject = null;
    if (dialog.open) dialog.close();
    document.title = pageTitle();
    markLocation();
  }
  window.addEventListener('hashchange', syncLocation);
  dialog.addEventListener('close', () => {
    if (!currentProject || dialog.open) return;
    currentProject = null;
    document.title = pageTitle();
    if (history.state?.fromGallery) history.back();
    else {
      history.replaceState(null, '', '#projects');
      $('#projects').scrollIntoView({ behavior: 'instant' });
      markLocation();
    }
  });
  syncLocation();
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  async function copyText(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = message;
    } catch {
      feedback.textContent = text;
      const range = document.createRange();
      range.selectNodeContents(feedback);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  function contact() {
    const url = `https://t.me/${profile.telegram}`;
    showPanel('', text('Связаться', 'Get in touch'), `@${profile.telegram}`);
    addAction(text('Написать в Telegram', 'Message on Telegram'), url, 'out');
    addAction(text('Скопировать ссылку', 'Copy link'), () => copyText(url, text('Ссылка скопирована', 'Link copied')), 'copy');
  }
  document.querySelectorAll('[data-panel="contact"]').forEach(button => { button.onclick = contact; });
  let lastRandom;
  $('#random').disabled = !projects.length;
  if (location.protocol !== 'file:') catalogRequest('/projects').then(items => {
    if (!Array.isArray(items) || !items.every(p => p?.slug && p.title && p.category && p.cover && Array.isArray(p.stack))) return;
    if (JSON.stringify(items) === JSON.stringify(projects)) return;
    projects = items;
    cityData.write('catalog', JSON.stringify(items));
    $('#random').disabled = !items.length;
    const selected = filters.querySelector('[aria-pressed=true]')?.dataset.category;
    selectCategory(items.some(project => project.category === selected) ? selected : '');
    if (location.hash.startsWith('#project/')) syncLocation();
  }).catch(error => console.warn('Using saved catalog', error));
  $('#random').onclick = () => {
    const pool = projects.length > 1 ? projects.filter(p => p !== lastRandom) : projects;
    lastRandom = pool[Math.floor(Math.random() * pool.length)];
    visitProject(lastRandom, projects);
  };

  // Original arpeggio. Scheduling against the audio clock keeps beats evenly spaced.
  const sound = $('.sound');
  let audio, beatTimer;
  function startMusic() {
    audio = new AudioContext();
    const notes = [[48, 55, 62, 63], [44, 51, 55, 60], [51, 58, 62, 67], [46, 53, 58, 65]];
    const pattern = [0, 1, 3, 2, 1, 2, 3, 1];
    let beat = 0, when = audio.currentTime + .03;
    function note(midi, duration, volume, type) {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(volume, when + .04);
      gain.gain.exponentialRampToValueAtTime(.0001, when + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(when);
      oscillator.stop(when + duration);
    }
    function play() {
      when = Math.max(when, audio.currentTime);
      while (when < audio.currentTime + .45) {
        const chord = notes[Math.floor(beat / 8) % 4];
        if (beat % 8 === 0) note(chord[0] - 12, 3.4, .085, 'sine');
        note(chord[pattern[beat % 8]] + 12, 1.5, .037, 'triangle');
        when += .31;
        beat++;
      }
    }
    play();
    beatTimer = setInterval(play, 180);
  }
  sound.hidden = !window.AudioContext;
  function updateMusicTitle() {
    sound.title = audio ? text('Выключить музыку', 'Turn music off') : text('Включить музыку', 'Turn music on');
  }
  bind(updateMusicTitle);
  sound.onclick = () => {
    if (audio) {
      clearInterval(beatTimer);
      audio.close();
      audio = null;
    } else startMusic();
    sound.setAttribute('aria-pressed', !!audio);
    updateMusicTitle();
  };
})();
