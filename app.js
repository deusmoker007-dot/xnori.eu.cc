(() => {
  function validCatalog(items) {
    if (!Array.isArray(items) || !items.length) return false;
    const slugs = new Set();
    const filled = value => typeof value === 'string' && value.trim().length > 0;
    return items.every(p => {
      if (!p || !filled(p.slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || slugs.has(p.slug)) return false;
      slugs.add(p.slug);
      return Object.hasOwn(categoryNames, p.category) && /^\d{4}$/.test(p.year) &&
        [p.title, p.caption, p.description, p.cover].every(filled) &&
        Array.isArray(p.stack) && p.stack.every(filled) &&
        (p.en == null || (typeof p.en === 'object' && !Array.isArray(p.en) && Object.values(p.en).every(v => typeof v === 'string'))) &&
        [p.source, p.url].every(url => url == null || url === '' || (filled(url) && URL.canParse(url) && new URL(url).protocol === 'https:'));
    });
  }

  const $ = selector => document.querySelector(selector);
  if (location.protocol !== 'file:') {
    try {
      const saved = JSON.parse(cityData.read('catalog'));
      if (validCatalog(saved)) projects = saved;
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
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = src;
    return img;
  }

  const revealDuration = 1000;
  const seenCovers = new Set();
  let nextReveal = 0;
  function revealCover(art) {
    const image = art.firstElementChild;
    if (reduced.matches || window.effectQuality?.isLow() || !art.isConnected || seenCovers.has(art.dataset.slug)) return;
    seenCovers.add(art.dataset.slug);
    const layer = element('canvas', 'pixel-pass');
    layer.width = 40;
    layer.height = 24;
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    layer.setAttribute('aria-hidden', 'true');
    image.after(layer);
    const begin = Math.max(performance.now(), nextReveal);
    nextReveal = begin + revealDuration;
    function start() {
      if (!layer.isConnected || (image instanceof Image && !image.naturalWidth)) return layer.remove();
      ctx.drawImage(image, 0, 0, 40, 24);
      layer.style.background = 'transparent';
      const cells = Array.from({ length: 960 }, (_, i) => {
        const x = i % 40, y = Math.floor(i / 40);
        return { x, y, at: (x * .65 + y * .35 + Math.random() * 12) / 46 };
      }).sort((a, b) => a.at - b.at);
      let next = 0;
      function paint(now) {
        if (!layer.isConnected || reduced.matches) return layer.remove();
        const progress = (now - begin) / revealDuration;
        while (next < cells.length && cells[next].at <= progress) {
          const { x, y } = cells[next++];
          ctx.clearRect(x, y, 1, 1);
        }
        if (next < cells.length) requestAnimationFrame(paint);
        else layer.remove();
      }
      setTimeout(() => requestAnimationFrame(paint), Math.max(0, begin - performance.now()));
    }
    if (image instanceof Image && !image.complete) {
      image.addEventListener('load', start, { once: true });
      image.addEventListener('error', () => layer.remove(), { once: true });
    } else start();
  }

  const visibleCovers = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .25) continue;
      visibleCovers.unobserve(entry.target);
      revealCover(entry.target);
    }
  }, { threshold: .25 });

  function moveCover(event) {
    if (event.pointerType !== 'mouse' || event.buttons || reduced.matches) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--pan-x', `${8 * ((event.clientX - rect.left) / rect.width - .5)}px`);
    card.style.setProperty('--pan-y', `${8 * ((event.clientY - rect.top) / rect.height - .5)}px`);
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

  function selectCategory(category, anchor, previousIndex = 0, switching = false) {
    filtered = category ? projects.filter(p => p.category === category) : projects;
    for (const button of filters.children) {
      const key = button.dataset.category;
      button.hidden = !!key && !projects.some(project => project.category === key);
      button.setAttribute('aria-pressed', key === category);
    }
    $('#count').textContent = String(filtered.length).padStart(2, '0');
    visibleCovers.disconnect();
    nextReveal = 0;
    gallery.replaceChildren();
    filtered.forEach((project, i) => {
      const card = element('button', 'card');
      const art = element('span', 'art');
      art.dataset.slug = project.slug;
      art.append(cover(project));
      if (project.pinOrder) {
        const star = element('span', 'pin-star');
        star.setAttribute('role', 'img');
        art.append(star);
      }
      const meta = element('span', 'meta');
      meta.append(element('strong'), element('span', 'caption'));
      card.append(art, meta);
      card.onclick = event => { if (!suppressClick || !event.detail) visitProject(project, filtered, card); };
      gallery.append(card);
      card.addEventListener('pointermove', moveCover);
      if (!anchor) visibleCovers.observe(art);
      if (!switching && !anchor && !reduced.matches) card.animate([{ opacity: .3, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 270, delay: Math.min(i, 2) * 40, easing: 'ease-out' });
    });
    updateCards();
    const index = filtered.findIndex(p => p.slug === anchor);
    gallery.scrollTo({ left: Math.min(lastStart, index < 0 ? previousIndex : index) * cardWidth(), behavior: 'instant' });
    showPosition();
  }
  function switchCategory(button) {
    const current = filters.querySelector('[aria-pressed=true]');
    if (current === button) return;
    const category = button.dataset.category;
    if (reduced.matches) return selectCategory(category);

    const bounds = gallery.getBoundingClientRect();
    const previous = new Map();
    filtered.forEach((project, i) => {
      const rect = gallery.children[i].getBoundingClientRect();
      if (rect.right > bounds.left && rect.left < bounds.right) previous.set(project.slug, rect);
    });
    const direction = button.offsetLeft >= current.offsetLeft ? 1 : -1;
    selectCategory(category, null, 0, true);
    const cards = Array.from(gallery.children);
    const targets = cards.map(card => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      const from = previous.get(filtered[i].slug);
      const to = targets[i];
      if (to.left >= bounds.right || to.top >= innerHeight) return;
      const dx = from ? from.left - to.left : direction * 18;
      const dy = from ? from.top - to.top : 6;
      if (from && Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      card.animate([
        { opacity: from ? 1 : 0, transform: `translate(${dx}px, ${dy}px)` },
        { opacity: 1, transform: 'none' }
      ], { duration: 300, delay: from ? 0 : 40 + Math.min(i, 3) * 35, fill: 'backwards', easing: 'cubic-bezier(.22,.75,.25,1)' });
    });
  }

  for (const category of ['', 'Веб', 'Игры', 'Приложения']) {
    const button = element('button');
    bind(() => { button.textContent = category ? categoryName(category) : text('Все', 'All'); });
    button.dataset.category = category;
    button.onclick = () => switchCategory(button);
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
    releaseStatus.dataset.state = '';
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
    releaseStatus.dataset.state = state === 'error' ? 'error' : state === 'loading' ? 'loading' : state === 'none' ? 'empty' : '';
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
    dialog.classList.remove('contact-panel');
    art.replaceChildren();
    projectNav.hidden = true;
    resetRelease();
    $('.kicker').hidden = !kicker;
    $('.kicker').textContent = kicker || '';
    $('#dialog-title').textContent = title;
    $('.description').textContent = description;
    $('.description').classList.remove('contact-handle');
    $('.panel-text .tags').replaceChildren(...tags.map(text => element('span', '', text)));
    actions.replaceChildren();
    actions.classList.remove('contact-actions');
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
  const projectNav = $('.project-nav');
  let projectList = [];
  function stepProject(delta) {
    if (!currentProject || projectNav.hidden || dialog.classList.contains('closing')) return;
    const index = projectList.indexOf(currentProject);
    const focus = document.activeElement;
    visitProject(projectList[(index + delta + projectList.length) % projectList.length], projectList);
    if (projectNav.contains(focus)) focus.focus({ preventScroll: true });
    if (!reduced.matches) art.firstElementChild.animate([
      { opacity: .5, transform: `translateX(${delta * 10}px)` }, { opacity: 1, transform: 'none' }
    ], { duration: 200, easing: 'ease-out' });
  }
  $('#project-prev').onclick = () => stepProject(-1);
  $('#project-next').onclick = () => stepProject(1);
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || projectNav.hidden) return;
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    stepProject(event.key === 'ArrowLeft' ? -1 : 1);
  });

  function showArtwork(project) {
    const { screenshots, stage } = projectExtras[project.slug] || {};
    if (stage) $('.kicker').append(' ', element('span', 'project-stage', text(...stage)));
    const main = cover(project);
    art.append(main);
    if (!screenshots?.length) return;
    const strip = element('div', 'panel-shots');
    const images = [main, ...screenshots.map((src, i) => {
      const img = element('img', 'screenshot');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = src;
      img.alt = `${field(project, 'title')} — ${text('скриншот', 'screenshot')} ${i + 1}`;
      return img;
    })];
    images.forEach((image, i) => {
      const button = element('button');
      button.setAttribute('aria-label', i ? image.alt : text('Обложка', 'Cover'));
      button.setAttribute('aria-pressed', i === 0);
      button.append(i ? image.cloneNode() : cover(project));
      button.onclick = () => {
        art.firstElementChild.replaceWith(image);
        for (const item of strip.children) item.setAttribute('aria-pressed', item === button);
      };
      strip.append(button);
    });
    art.append(strip);
  }
  const markLocation = () => {
    const active = currentProject ? '#projects' : location.hash || '#home';
    menu.querySelectorAll('a').forEach(a => {
      if (a.hash === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  let panelMotion;
  function animatePanel(card, closing = false) {
    const rect = card?.getBoundingClientRect();
    const target = dialog.getBoundingClientRect();
    const visible = rect && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth && rect.width;
    const scale = visible ? rect.width / target.width : 1;
    const crop = visible ? Math.max(0, target.height - rect.height / scale) : 0;
    const folded = visible ? {
      transform: `translate(${rect.left - target.left}px, ${rect.top - target.top}px) scale(${scale})`,
      clipPath: `inset(0 0 ${crop}px round ${16 / scale}px)`, opacity: .85
    } : { transform: 'translateY(10px) scale(.98)', opacity: 0 };
    const expanded = { transform: 'none', clipPath: 'inset(0 round 20px)', opacity: 1 };
    const duration = closing ? 250 : 350;
    const motion = dialog.animate(closing ? [expanded, folded] : [folded, expanded], {
      duration, fill: 'both', easing: closing ? 'cubic-bezier(.45,0,.4,1)' : 'cubic-bezier(.2,.75,.2,1)'
    });
    const details = $('.panel-text').animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: duration * .6, delay: closing ? 0 : duration * .4,
      direction: closing ? 'reverse' : 'normal', fill: 'both'
    });
    panelMotion = { motion, details };
    motion.onfinish = () => {
      motion.cancel();
      details.cancel();
      panelMotion = null;
      if (dialog.classList.contains('closing')) dialog.close();
    };
  }
  function dismissPanel() {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    if (!dialog.classList.contains('project-panel') || reduced.matches) return dialog.close();
    dialog.classList.add('closing');
    if (panelMotion) {
      if (!panelMotion.motion.currentTime) return dialog.close();
      panelMotion.motion.reverse();
      panelMotion.details.reverse();
      return;
    }
    const card = gallery.children[filtered.findIndex(p => p.slug === currentProject?.slug)];
    animatePanel(dialog.scrollTop || art.firstElementChild?.classList.contains('screenshot') ? null : card, true);
  }
  function showProject(project, list, card) {
    const opening = !dialog.open;
    dialog.classList.add('project-panel');
    currentProject = project;
    const title = field(project, 'title');
    document.title = `${title} — ${pageTitle()}`;
    showPanel(`${categoryName(project.category)} · ${project.year}`, title, field(project, 'description'), project.stack);
    projectList = list;
    projectNav.hidden = list.length < 2;
    showArtwork(project);
    loadRelease(project);
    if (project.source) addAction(text('Исходный код', 'Source code'), project.source, 'out', text('Код', 'Code'));
    else if (project.url && project.slug === 'slimerush') addAction(text('Играть в браузере', 'Play in browser'), project.url, 'out', text('Играть', 'Play'));
    else if (project.url) addAction(text('Открыть проект', 'View project'), project.url, 'out', text('Открыть', 'View'));
    const link = canonical + projectHash(project);
    addAction(text('Скопировать ссылку', 'Copy link'), () => copyText(link, text('Ссылка скопирована', 'Link copied')), 'link', text('Ссылка', 'Copy link'));
    if (opening && !reduced.matches) animatePanel(card);
    markLocation();
  }
  function visitProject(project, list, card) {
    // Keep one history entry per open dialog so Back dismisses the whole gallery tour.
    const method = currentProject ? 'replaceState' : 'pushState';
    history[method](currentProject ? history.state : { fromGallery: true }, '', projectHash(project));
    showProject(project, list, card);
  }
  function syncLocation() {
    const project = projects.find(p => projectHash(p) === location.hash);
    if (project) return showProject(project, projects);
    dismissPanel();
    currentProject = null;
    document.title = pageTitle();
    markLocation();
  }
  window.addEventListener('hashchange', syncLocation);
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.classList.remove('project-panel', 'closing');
    panelMotion?.motion.cancel();
    panelMotion?.details.cancel();
    panelMotion = null;
    if (!currentProject) return;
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
  close.onclick = dismissPanel;
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismissPanel(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) dismissPanel(); });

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
    const username = `@${profile.telegram}`;
    showPanel('', 'Telegram', username);
    dialog.classList.add('contact-panel');
    actions.classList.add('contact-actions');
    const handle = $('.description');
    handle.classList.add('contact-handle');
    handle.replaceChildren(element('span', '', username));
    const copyUsername = element('button', 'handle-copy');
    copyUsername.type = 'button';
    copyUsername.setAttribute('aria-label', text('Скопировать ник', 'Copy username'));
    copyUsername.title = text('Скопировать ник', 'Copy username');
    copyUsername.append(icon('copy'));
    copyUsername.onclick = async () => {
      try {
        await navigator.clipboard.writeText(username);
        feedback.textContent = text('Ник скопирован', 'Username copied');
      } catch {
        feedback.textContent = text('Не удалось скопировать — ник можно выделить вручную', 'Could not copy — select the username manually');
        const range = document.createRange();
        range.selectNodeContents(handle.firstElementChild);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    };
    handle.append(copyUsername);
    addAction(text('Открыть Telegram', 'Open Telegram'), url, 'out');
    addAction(text('Скопировать ссылку', 'Copy link'), async () => {
      try {
        await navigator.clipboard.writeText(url);
        feedback.textContent = text('Ссылка скопирована', 'Link copied');
      } catch {
        feedback.textContent = text('Буфер обмена недоступен', 'Clipboard unavailable');
      }
    }, 'link');
  }
  document.querySelectorAll('[data-panel="contact"]').forEach(button => { button.onclick = contact; });
  let lastRandom;
  $('#random').disabled = !projects.length;
  function applyCatalog(items) {
    const json = JSON.stringify(items);
    if (json === JSON.stringify(projects)) return;
    const selected = filters.querySelector('[aria-pressed=true]')?.dataset.category;
    const category = items.some(p => p.category === selected) ? selected : '';
    const anchor = filtered[active]?.slug;
    const focused = filtered[Array.from(gallery.children).indexOf(document.activeElement)]?.slug;
    projects = items;
    cityData.write('catalog', json);
    $('#random').disabled = !items.length;
    selectCategory(category, anchor, category === selected ? active : 0);
    if (focused) gallery.children[filtered.findIndex(p => p.slug === focused)]?.focus({ preventScroll: true });
    if (location.hash.startsWith('#project/')) syncLocation();
  }

  if (location.protocol !== 'file:') {
    let retryDelay = 3000;
    let timer;
    let loading = false;
    async function refreshCatalog() {
      clearTimeout(timer);
      if (loading || !navigator.onLine || document.hidden) return;
      loading = true;
      let items;
      try {
        items = await catalogRequest('/projects', { cache: 'no-store' });
        if (!validCatalog(items)) throw new Error('Invalid project catalog');
      } catch (error) {
        console.warn('Using saved catalog', error);
        timer = setTimeout(refreshCatalog, retryDelay);
        retryDelay = Math.min(60000, retryDelay * 2);
        return;
      } finally {
        loading = false;
      }
      retryDelay = 3000;
      applyCatalog(items);
    }
    window.addEventListener('online', refreshCatalog);
    document.addEventListener('visibilitychange', refreshCatalog);
    refreshCatalog();
  }
  const dice = $('#random');
  const faces = ['4', '08', '048', '0268', '02468', '023568'];
  function rollDice() {
    const pips = dice.querySelector('.pips');
    const result = Math.floor(Math.random() * faces.length);
    const turn = dice.querySelector('svg').animate([
      { transform: 'rotate(0)' },
      { transform: 'translateY(-6px) rotate(300deg)', offset: .42 },
      { transform: 'rotate(370deg)', offset: .78 },
      { transform: 'rotate(360deg)' }
    ], { duration: 520, easing: 'ease-out' });
    function draw() {
      const step = Math.min(5, Math.floor(turn.currentTime / 80));
      const face = faces[(result + 5 - step) % 6];
      pips.setAttribute('d', Array.from(face, n => `M${5 + n % 3 * 5} ${4 + Math.floor(n / 3) * 5}h4v4h-4z`).join(''));
      if (step < 5 && turn.playState === 'running') requestAnimationFrame(draw);
    }
    draw();
    return turn.finished;
  }
  dice.onclick = async () => {
    if (dice.hasAttribute('aria-busy')) return;
    if (!reduced.matches) {
      dice.setAttribute('aria-busy', 'true');
      try { await rollDice(); }
      finally { dice.removeAttribute('aria-busy'); }
    }
    if (dialog.open || !projects.length) return;
    const pool = projects.length > 1 ? projects.filter(p => p.slug !== lastRandom?.slug) : projects;
    lastRandom = pool[Math.floor(Math.random() * pool.length)];
    visitProject(lastRandom, projects);
  };

  // Original arpeggio. Scheduling against the audio clock keeps beats evenly spaced.
  const sound = $('.sound');
  const musicControl = $('.music-control');
  const volumeControl = $('.volume');
  const radioURL = 'https://kathy.torontocast.com:3330/stream';
  let audio, radio, beatTimer, radioTimer, volume = .065;
  try {
    volume = Math.max(0, Math.min(1, Number(localStorage.getItem('site-music-volume') ?? .065)));
  } catch {}
  volumeControl.value = volume;
  volumeControl.oninput = () => {
    volume = Number(volumeControl.value);
    if (radio) radio.volume = volume;
    if (audio) audio.master.gain.setTargetAtTime(volume, audio.currentTime, .06);
    try { localStorage.setItem('site-music-volume', volume); } catch {}
  };
  function stopRadio() {
    clearTimeout(radioTimer);
    if (radio) {
      radio.pause();
      radio.removeAttribute('src');
      radio.load();
      radio = null;
    }
  }
  function stopSynth() {
    clearInterval(beatTimer);
    if (audio) { audio.close(); audio = null; }
  }
  function startMusic() {
    audio = new AudioContext();
    const master = audio.createGain();
    master.gain.value = volume;
    master.connect(audio.destination);
    audio.master = master;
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
      oscillator.connect(gain).connect(master);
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
    const playing = audio || radio;
    musicControl.classList.toggle('volume-open', !!playing);
    sound.title = playing ? text('Выключить музыку', 'Turn music off') : text('Включить музыку', 'Turn music on');
    sound.setAttribute('aria-label', sound.title);
  }
  bind(updateMusicTitle);
  sound.onclick = () => {
    if (audio || radio) {
      stopRadio();
      stopSynth();
    } else {
      radio = new Audio(radioURL);
      radio.preload = 'none';
      radio.volume = volume;
      const currentRadio = radio;
      const fallback = () => {
        if (radio !== currentRadio) return;
        stopRadio();
        startMusic();
        sound.setAttribute('aria-pressed', 'true');
        updateMusicTitle();
      };
      currentRadio.addEventListener('playing', () => clearTimeout(radioTimer), { once: true });
      currentRadio.addEventListener('error', fallback, { once: true });
      radioTimer = setTimeout(fallback, 15000);
      currentRadio.play().catch(fallback);
    }
    sound.setAttribute('aria-pressed', !!(audio || radio));
    updateMusicTitle();
  };
})();
