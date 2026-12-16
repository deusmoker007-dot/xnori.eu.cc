(() => {
  const heading = document.querySelector('#hello');
  const label = heading.querySelector('[data-name]');
  const cursor = heading.querySelector('i');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const letters = label.textContent;
  if (!letters) return;

  const bitmap = document.createElement('canvas');
  const ink = bitmap.getContext('2d', { willReadFrequently: true });
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const preview = ['file:', 'oc-preview:'].includes(location.protocol);
  const weather = { rain: 'rainy...', snow: 'brrr...', night: 'good night', sunset: 'so pretty' };
  const activeSky = () => document.querySelector('[data-sky][aria-pressed=true]').dataset.sky;
  const between = (min, max) => min + Math.random() * (max - min);
  const idleDelay = 90000;
  let idleTimer, idle = false, lastPhrase, pending, timer, sequence, visible = false;
  let visits = [], firstTypo = preview;
  heading.setAttribute('aria-label', letters);
  let frame, lastTime, pointer, pieces, padding, size, bottom;

  function holiday(date) {
    const day = (date.getMonth() + 1) * 100 + date.getDate();
    if (day >= 1225 || day <= 107) return 'happy ny!';
    return { 214: '<3', 401: 'not xnori', 1031: 'boo!' }[day];
  }

  function fit(phrase) {
    label.style.fontSize = '';
    if (phrase === letters || !ink) return;
    const style = getComputedStyle(heading);
    const base = parseFloat(style.fontSize);
    const available = heading.parentElement.clientWidth * (matchMedia('(max-width: 740px)').matches ? .96 : .49);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.letterSpacing = style.letterSpacing;
    const width = ink.measureText(phrase).width;
    const limit = available - base * .68;
    if (width > limit) label.style.fontSize = `${Math.floor(base * limit / width)}px`;
  }

  function keystroke(value) {
    const backspace = value.length < label.textContent.length;
    label.textContent = value;
    heading.dispatchEvent(new CustomEvent('nickname-key', { detail: backspace }));
  }

  function* erase() {
    cursor.style.animation = 'none';
    while (label.textContent.length) {
      keystroke(label.textContent.slice(0, -1));
      yield 60;
    }
  }

  let currentText = letters;
  function* write(phrase, mistake = false) {
    currentText = phrase;
    fit(phrase);
    cursor.style.animation = 'none';
    label.textContent = '';
    if (phrase === letters) yield 120;
    const typo = mistake ? phrase.search(/[a-z](?=[a-z])/i) + 1 : -1;
    for (let i = 0; i < phrase.length; i++) {
      if (i === typo && typo > 0) {
        keystroke(label.textContent + (phrase[i] === 'i' ? 'o' : 'i'));
        yield 330;
        keystroke(phrase.slice(0, i));
        yield 160;
      }
      keystroke(label.textContent + phrase[i]);
      yield phrase === letters ? 140 : between(90, 150);
    }
    cursor.style.animation = '';
  }

  let weatherPhrase;
  function* showPhrase(phrase) {
    weatherPhrase = Object.values(weather).includes(phrase) ? phrase : null;
    yield* erase();
    yield 180;
    yield* write(phrase, firstTypo || Math.random() < .28);
    firstTypo = false;
    lastPhrase = phrase;
    yield between(3000, 5000);
    weatherPhrase = null;
    yield* erase();
    yield* write(letters);
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (visible && !document.hidden && !motion.matches) timer = setTimeout(advance, delay);
  }

  function advance() {
    if (pieces) return schedule(150);
    if (!sequence) {
      const options = [pending, holiday(new Date()), weather[activeSky()]];
      const phrase = options.find(value => value && value !== lastPhrase);
      pending = null;
      if (phrase) sequence = showPhrase(phrase);
    }
    if (sequence) {
      const step = sequence.next();
      if (!step.done) return schedule(step.value);
      sequence = null;
    }
    schedule(pending ? 600 : preview ? between(7000, 12000) : between(30000, 60000));
  }

  function requestPhrase(phrase) {
    if (!visible || motion.matches) return;
    pending = phrase;
    if (!sequence) schedule(650);
  }

  for (const button of document.querySelectorAll('[data-sky]')) {
    button.addEventListener('click', () => {
      const next = weather[button.dataset.sky];
      if (!weatherPhrase) return requestPhrase(next);
      if (weatherPhrase === next) return;
      pending = null;
      sequence = showPhrase(next);
      weatherPhrase = next;
      schedule(100);
    });
  }
  function activity() {
    clearTimeout(idleTimer);
    if (idle) {
      idle = false;
      document.dispatchEvent(new CustomEvent('city-idle', { detail: false }));
      if (pending === 'afk?') pending = null;
    }
    if (!visible || document.hidden || motion.matches) return;
    idleTimer = setTimeout(() => {
      idle = true;
      document.dispatchEvent(new CustomEvent('city-idle', { detail: true }));
      requestPhrase('afk?');
    }, idleDelay);
  }
  for (const event of ['pointermove', 'pointerdown', 'keydown', 'scroll']) {
    window.addEventListener(event, activity, { passive: true });
  }
  heading.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    const now = performance.now();
    visits = visits.filter(t => now - t < 4000);
    visits.push(now);
    if (visits.length >= 3) {
      visits = [];
      requestPhrase('hey!');
    }
  });

  function syncVisibility() {
    clearTimeout(timer);
    activity();
    if (visible && !document.hidden && !motion.matches) {
      schedule(sequence ? 0 : preview ? between(7000, 12000) : between(30000, 60000));
    } else {
      reset();
      pending = sequence = weatherPhrase = null;
      label.textContent = letters;
      fit(letters);
      cursor.style.animation = '';
    }
  }
  if (!motion.matches) {
    sequence = write(letters);
    sequence.next();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  }).observe(heading);
  document.addEventListener('visibilitychange', syncVisibility);

  function splitLetters() {
    const style = getComputedStyle(label);
    const bounds = label.getBoundingClientRect();
    size = parseFloat(style.fontSize);
    bottom = document.querySelector('.choices').getBoundingClientRect().top - bounds.top - 12;
    padding = Math.ceil(size * 1.45);
    bitmap.width = Math.ceil(bounds.width);
    bitmap.height = Math.ceil(bounds.height);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.letterSpacing = style.letterSpacing;
    ink.fillStyle = style.color;
    ink.fillText(label.textContent, 0, cursor.getBoundingClientRect().bottom - bounds.top);
    canvas.width = bitmap.width + padding * 2;
    canvas.height = bitmap.height + padding * 2;
    canvas.style.inset = `${bounds.top - heading.getBoundingClientRect().top - padding}px auto auto -${padding}px`;
    heading.append(canvas);
    const pixels = ink.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const step = Math.max(3, Math.round(size / 24));
    pieces = [];
    for (let y = 0; y < bitmap.height; y += step) {
      for (let x = 0; x < bitmap.width; x += step) {
        let visible = false;
        for (let row = y; row < Math.min(y + step, bitmap.height) && !visible; row++) {
          for (let col = x; col < Math.min(x + step, bitmap.width); col++) {
            if (pixels[(row * bitmap.width + col) * 4 + 3]) { visible = true; break; }
          }
        }
        if (visible) pieces.push({ x, y, step, dx: 0, dy: 0, reach: .55 + Math.random() * .75, angle: Math.random() - .5 });
      }
    }
    label.style.opacity = '0';
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = pointer = pieces = null;
    canvas.remove();
    label.style.opacity = '';
  }

  function paint(time) {
    const blend = 1 - Math.exp(-Math.max(1, time - lastTime) / (pointer ? 74 : 105));
    lastTime = time;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let moving = false;
    for (const p of pieces) {
      let tx = 0, ty = 0;
      if (pointer) {
        const x = p.x + p.step / 2 - pointer.x, y = p.y + p.step / 2 - pointer.y;
        const distance = Math.hypot(x, y);
        const force = size * p.reach * Math.max(0, 1 - distance / size) ** 1.5;
        const angle = Math.atan2(y, x) + p.angle;
        tx = Math.cos(angle) * force;
        ty = Math.sin(angle) * force;
        if (ty > 0) {
          const room = Math.max(1, bottom - p.y - p.step);
          ty = room * Math.tanh(ty / room);
        }
      }
      p.dx += (tx - p.dx) * blend;
      p.dy += (ty - p.dy) * blend;
      if (Math.abs(tx - p.dx) + Math.abs(ty - p.dy) > .35) moving = true;
      ctx.drawImage(bitmap, p.x, p.y, p.step, p.step, padding + p.x + Math.round(p.dx), padding + p.y + Math.round(p.dy), p.step, p.step);
    }
    frame = moving ? requestAnimationFrame(paint) : null;
    if (!moving && !pointer) reset();
  }

  function animate() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(paint);
  }
  heading.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || !ink || !ctx) return;
    if (!label.textContent || cursor.style.animationName === 'none') return;
    if (!pieces) splitLetters();
    const bounds = label.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    animate();
  });
  function gather() {
    if (!pieces) return;
    pointer = null;
    animate();
  }
  heading.addEventListener('pointerleave', gather);
  heading.addEventListener('pointercancel', gather);
  window.addEventListener('blur', gather);
  new ResizeObserver(reset).observe(heading);
  window.addEventListener('resize', () => fit(sequence ? currentText : letters));
  motion.addEventListener('change', syncVisibility);
})();
