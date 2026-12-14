(() => {
  const $ = selector => document.querySelector(selector);
  const { text, bind } = locale;
  const game = $('.game'), canvas = $('#run');
  const { c, box, line, oval, glow, sprite } = pixelSurface(canvas);
  const start = $('.start'), restart = $('#restart'), points = $('#points');
  const record = $('#record'), lives = $('#lives');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const shortMenu = matchMedia('(max-width: 580px)');
  const round = Math.round, floor = 131;
  const ink = '#100e25';
  const stunDuration = .78;
  let best = Number(cityData.read('best'));
  if (!Number.isSafeInteger(best) || best < 0) best = 0;
  record.textContent = best;
  const hearts = lives.querySelectorAll('svg');
  let w, sky, towers, playerX, mobile, run, frame, last;

  function backdrop() {
    const sky = document.createElement('canvas');
    sky.width = w;
    sky.height = 156;
    const { box, oval, gradient, glow, line } = pixelSurface(sky);
    box(0, 0, w, 156, gradient(0, 134, '#191339', '#412680', '#8041ae', '#ea759f', '#ffb383'));
    const mx = round(w * (mobile ? .81 : .78)), my = mobile ? 79 : 53, radius = mobile ? 20 : 32;
    for (let i = 0; i < w; i++) {
      const x = Math.random() * w, y = Math.random() * 95;
      box(x, y, 1, 1, i % 3 ? '#d4a0ff82' : '#ffe7e0');
      if (i % 16 === 0) {
        line(x - 1, y, x + 1, y, '#ffc7ef');
        line(x, y - 1, x, y + 1, '#ffc7ef');
      }
    }
    glow(mx, my, radius * 2.4, '#f782b9a8');
    oval(mx, my, radius + 2, radius + 2, '#ffddab36');
    oval(mx, my, radius, radius, gradient(my - radius, radius * 2, '#fffbdf', '#ffcf97', '#ff856f'));
    for (let i = 0; i < 5; i++) {
      box(mx - radius, my + i * 5, radius * 2, i > 2 ? 3 : 1, '#ec7ba2');
    }
    for (let i = 0; i < 58; i++) {
      box(Math.random() * w, 55 + Math.random() * 45, 4 + Math.random() * 39, 1, '#ffbed556');
    }
    return sky;
  }

  function skyline(near) {
    const city = document.createElement('canvas');
    city.width = 540;
    city.height = 156;
    const { box, glow } = pixelSurface(city);
    const rand = n => Math.floor(n * Math.random());
    for (let x = 0; x < city.width;) {
      const width = 9 + rand(20), y = near ? 91 + rand(32) : 66 + rand(38);
      const face = near ? '#24194c' : '#553589', side = near ? '#382560' : '#7c4095';
      const light = ['#ff709b', '#ad89ff', '#ffd08e', '#59d7e7'][rand(4)];
      box(x, y, width, 140 - y, face);
      box(x + width - 4, y, 4, 140 - y, side);
      box(x + 2, y - 3, width - 6, 3, face);
      if (rand(3) === 0) {
        box(x + 4, y - 12, 1, 10, face);
        box(x + 4, y - 12, 1, 1, '#ffacbd');
        box(x, y, width, 1, light);
        glow(x + width / 2, y, 14, light + '48');
      }
      for (let i = x + 2; i < x + width - 2; i += 4) {
        for (let j = y + 3; j < floor; j += 5) {
          box(i, j, 2, 2, rand(4) ? '#160d3f50' : light);
        }
      }
      x += width + rand(3);
    }
    return city;
  }

  function scene(distance) {
    c.drawImage(sky, 0, 0);
    towers.forEach((tile, i) => {
      const offset = round(distance * (i ? .42 : .14)) % tile.width;
      for (let x = -offset; x < w; x += tile.width) c.drawImage(tile, x, 0);
    });
    box(0, floor, w, 25, '#16112f');
    box(0, floor, w, 1, '#ffbe9e');
    box(0, floor + 1, w, 3, '#9c588b');
    box(0, floor + 4, w, 2, '#463066');
    for (let x = -(round(distance) % 65); x < w; x += 65) {
      box(x, floor + 1, 2, 4, '#2f1b48');
      box(x + 8, floor + 2, 12, 1, '#f28c9c');
      box(x + 6, floor + 10, 55, 13, '#23193c');
      for (let k = 0; k < 5; k++) box(x + k * 11 + 9, floor + 12, 7, 7, k === 2 ? '#774073' : '#100e27');
    }
  }

  const star = [
    '.....a.....', '....aya....', '....aya....', 'aaawyyyyaaa', '.aywyyyyya.', '..ayyyyya..',
    '..ayyyyya..', '..ayyyyya..', '.ayyyayyya.', '.ayaa.aaya.', '.aa.....aa.',
  ];
  function sparkle(x, y) {
    glow(x, y, 13, '#ffb34088');
    sprite(x - 5, y - 5, star, { a: '#ff9235', y: '#ffe568', w: '#fffce0' });
  }
  function obstacle(x, height) {
    const y = floor - height;
    box(x - 2, y, 20, height, ink);
    box(x, y + 2, 16, height - 2, '#964573');
    box(x, y + 4, 16, height - 5, '#52294f');
    box(x - 2, y, 20, 2, '#ff779b');
    for (let i = 0; i < 3; i++) line(x + i * 5, y + 8, x + 3 + i * 5, y + 4, '#ff9e79', 2);
    for (let i = y + 12; i < floor - 1; i += 3) box(x + 2, i, 12, 1, ink);
  }

  function cat(x, y, stride, leap, size = 1, dizzy = false) {
    c.save();
    c.translate(round(x), round(y));
    c.scale(size, size);
    const body = dizzy ? -7 + round(Math.sin(stride)) : leap ? -10 : -8 - round(Math.cos(stride * 2));
    const stretch = dizzy ? 0 : leap ? 5 : round(Math.sin(stride) * 5);
    for (let i = 0; i < 15; i++) {
      const ty = body - 1 + Math.sin(stride - i / 3) * i / 5 - i * .22;
      box(-7 - i, ty, 3, 3, ink);
      box(-7 - i, ty, 1, 1, '#633865');
    }
    for (const side of [-1, 1]) {
      if (dizzy) {
        box(side * 6 - 1, body, 3, -body, ink);
        box(side * 6 - 1, -2, 5, 2, ink);
        continue;
      }
      for (const step of [-1, 1]) {
        const paw = side * (6 + step * stretch), lift = leap ? (step === 1 ? 4 : 1) : Math.max(0, round(Math.cos(stride) * step * side * 3));
        line(side * 6, body, paw, -3 - lift, ink, 3);
        box(paw, -2 - lift, 4, 2, ink);
      }
    }
    oval(0, body, 10, 5, ink);
    line(-7, body - 4, 5, body - 4, '#492963');
    const head = body - (dizzy ? 5 : 6);
    c.save();
    if (dizzy) c.translate(round(2 * Math.sin(stride)), 0);
    oval(8, head, 7, 6, ink);
    for (let i = 0; i < 5; i++) {
      box(2, head - 10 + i, i + 1, 6, ink);
      box(13 - i, head - 10 + i, i + 1, 6, ink);
    }
    box(2, head - 10, 1, 6, '#ab65a6');
    box(13, head - 10, 1, 6, '#ff9692');
    if (dizzy) {
      line(9, head - 2, 12, head + 1, '#ffe099');
      line(12, head - 2, 9, head + 1, '#ffe099');
    } else box(10, head - 2, 2, 3, '#ffdf7d');
    box(15, head, 2, 2, ink);
    c.restore();
    line(3, head + 4, 10, head + 6, '#fa4569', 2);
    line(3, head + 4, -5, head + 2, '#ff627a', 2);
    line(-5, head + 2, -13, head + (leap ? -1 : 3 * Math.sin(stride)), '#da3e74', 2);
    box(10, head + 7, 2, 2, '#ffe777');
    c.restore();
  }

  function recoilDistance() {
    return reduced.matches ? 0 : Math.min(18, playerX - 22);
  }
  function drawStun() {
    const t = stunDuration - run.stun;
    const recoil = Math.min(1, t / .18);
    const settle = run.lives ? Math.min(1, run.stun / .14) : 1;
    const offset = recoilDistance() * recoil * (2 - recoil) * settle;
    const x = playerX - round(offset);
    const y = floor - run.height;
    const phase = reduced.matches ? 0 : t * 14;
    oval(x, floor + 1, 12, 1, '#30123d99');
    cat(x, y, phase, false, 1, true);
    for (let i = 0; i < 3; i++) {
      const angle = phase + i * Math.PI * 2 / 3;
      const depth = Math.sin(angle);
      const sx = x + 8 + round(13 * Math.cos(angle));
      const sy = y - 32 + round(4 * depth);
      const radius = depth > 0 ? 3 : 2;
      glow(sx, sy, 8, '#ffb23699');
      box(sx - radius, sy, radius * 2 + 1, 1, '#ffcf48');
      box(sx, sy - radius, 1, radius * 2 + 1, '#ffcf48');
      box(sx - 1, sy - 1, 3, 3, depth > 0 ? '#fffbd1' : '#ffe577');
    }
  }

  let groomingTimer, visible = false;
  function drawGrooming() {
    const t = reduced.matches ? .48 : (performance.now() - run.finishedAt) / 1000;
    const cycle = t % 2.6;
    const lick = cycle < 1.8 ? Math.max(0, Math.sin((cycle - .26) * Math.PI * 4)) : 0;
    const lift = Math.max(0, Math.min(1, (cycle - .08) * 6, (2 - cycle) * 6));
    const dip = round(lift + 2 * lick);
    const paw = -4 - round(8 * lift);
    const x = playerX - recoilDistance();
    scene(run.distance);
    c.save();
    c.translate(x, floor);
    oval(0, 1, 16, 1, '#30123d99');
    for (let i = 0; i < 15; i++) {
      const y = -5 - (i / 14) ** 3 * (6 + 3 * Math.sin(t * 5));
      box(-6 - i, y, 4, 4, ink);
      box(-6 - i, y, 1, 1, '#704380');
    }
    oval(-3, -6, 8, 5, ink);
    oval(1, -10, 6, 8, ink);
    box(-6, -3, 9, 3, ink);
    box(4, -7, 4, 7, ink);
    box(5, -2, 5, 2, '#39234c');
    line(-5, -13, 7, -11, '#fc5378', 2);
    box(5, -9, 2, 2, '#ffda6a');
    c.save();
    c.translate(round(lift * 2), dip);
    oval(3, -20, 8, 6, ink);
    for (let i = 0; i < 6; i++) {
      box(-5, -30 + i, i + 1, 7, ink);
      box(9 - i, -30 + i, i + 1, 7, ink);
    }
    box(-5, -30, 1, 7, '#ab65a6');
    box(9, -30, 1, 6, '#ff9692');
    for (const eye of [0, 7]) {
      if (lift) {
        box(eye, -19, 3, 1, '#ffdc8b');
        box(eye + 1, -18, 1, 1, '#ffdc8b');
      } else box(eye + 1, -21, 2, 3, '#ffdf7d');
    }
    box(5, -17, 2, 1, '#ff9e9e');
    if (lick > .1) line(6, -15, 8, -15 + 4 * lick, '#ff81a0', 2);
    c.restore();
    line(0, -7, 10, paw, '#33214c', 3);
    oval(11, paw, 3, 2, '#4a2b62');
    box(10, paw - 2, 3, 1, '#e79ac0');
    c.restore();
  }
  function scheduleGrooming() {
    clearInterval(groomingTimer);
    if (game.dataset.state !== 'over') return;
    drawGrooming();
    if (visible && !document.hidden && !reduced.matches) groomingTimer = setInterval(drawGrooming, 80);
  }

  function draw() {
    if (game.dataset.state === 'over') return drawGrooming();
    if (game.dataset.state !== 'playing') {
      scene(0);
      const x = round(w * (mobile ? .66 : .69));
      const y = mobile ? 121 : 103;
      obstacle(x - 2, 15);
      c.save();
      c.translate(x, y);
      c.rotate(-.12);
      cat(0, 0, 1.75, true, mobile ? 1 : 2);
      c.restore();
      for (let i = 0; i < 3; i++) {
        const sx = x + (mobile ? 22 : 39) + i * (mobile ? 12 : 24);
        sparkle(sx, y - (mobile ? 12 : 24) + i * i * (mobile ? 4 : 6));
      }
      return;
    }
    scene(run.distance);
    for (const item of run.items) {
      const x = playerX + item.at - run.distance;
      if (x > w + 20) continue;
      if (item.star) sparkle(x, floor - item.height);
      else obstacle(x - 8, item.height);
    }
    if (run.stun) drawStun();
    else {
      oval(playerX, floor + 1, 12, 1, '#30123d99');
      cat(playerX, floor - run.height, run.distance / 6.4, run.height > 0);
    }
    for (const p of run.sparks) box(p.x, p.y, p.size, p.size, p.color);
  }

  function resize() {
    w = canvas.width = Math.max(138, round(canvas.clientWidth * 156 / canvas.clientHeight));
    mobile = shortMenu.matches;
    playerX = Math.max(33, Math.min(90, round(w * .21)));
    sky = backdrop();
    towers = [skyline(false), skyline(true)];
    draw();
  }
  function spawn() {
    while (run.next < run.distance + w + 50) {
      const at = run.next, high = run.next > 600 && Math.random() < .32;
      run.items.push({ at, height: high ? 24 : 16 });
      for (let i = -1; i <= 1; i++) {
        run.items.push({ at: at + i * 21, height: (high ? 75 : 50) - i * i * 9, star: true });
      }
      run.next += 168 + Math.random() * 92;
    }
  }
  function burst(x, y, color, size = 2) {
    if (reduced.matches) return;
    for (let i = 0; i < 9; i++) {
      run.sparks.push({ x, y, color, size, dx: Math.random() * 100 - 75, dy: -Math.random() * 90, time: .35 });
    }
  }
  function jump() {
    if (game.dataset.state !== 'playing' || run.stun || run.jumps >= 2) return;
    run.v = 248;
    run.jumps++;
    burst(playerX, floor - run.height - 1, run.jumps === 2 ? '#83ffe2' : '#dcc1ff');
  }
  function score() {
    const value = Math.floor(run.distance / 10) + run.stars * 20;
    if (value !== run.score) {
      run.score = value;
      points.textContent = value;
    }
  }
  function health() {
    lives.setAttribute('aria-label', text(`Жизней осталось ${run.lives}`, `Lives left: ${run.lives}`));
    hearts.forEach((heart, i) => heart.classList.toggle('lost', i >= run.lives));
  }
  function update(dt) {
    const stunned = run.stun > 0;
    const recoverySpeed = run.stun > stunDuration - .06 ? 0 : 60;
    const speed = stunned ? recoverySpeed : Math.min(174, 106 + run.distance / 73);
    run.distance += speed * dt;
    run.stun = Math.max(0, run.stun - dt);
    run.v -= 740 * dt;
    run.height = Math.max(0, run.height + run.v * dt);
    if (!run.height) run.v = run.jumps = 0;
    spawn();
    run.items = run.items.filter(item => {
      const dx = item.at - run.distance;
      if (dx < -playerX - 20) return false;
      if (stunned || run.stun) return true;
      if (item.star) {
        if (Math.abs(dx) < 14 && Math.abs(run.height + 11 - item.height) < 15) {
          run.stars++;
          burst(playerX + dx, floor - item.height, '#ffe581');
          return false;
        }
      } else if (Math.abs(dx) < 16 && run.height < item.height - 2) {
        run.stun = stunDuration;
        run.v = reduced.matches ? 0 : 112;
        run.lives--;
        health();
        burst(playerX + dx + 6, floor - item.height / 2, '#bd517b', 4);
        burst(playerX + 10, floor - run.height - 8, '#ff6383');
        return false;
      }
      return true;
    });
    run.sparks = run.sparks.filter(p => {
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      p.dy += 290 * dt;
      p.time -= dt;
      return p.time > 0;
    });
    if (run.lives) score();
  }
  function tick(now) {
    const elapsed = Math.min(.065, (now - last) / 1000);
    last = now;
    // Small physics steps keep the same jump and collision margins on slower devices.
    for (let dt = elapsed; dt > 0; dt -= 1 / 120) {
      update(Math.min(dt, 1 / 120));
      if (!run.lives && !run.stun) return stop(true);
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  function play(reset) {
    if (game.dataset.state === 'playing') return;
    clearInterval(groomingTimer);
    if (reset) {
      run = { distance: 0, height: 0, v: 0, jumps: 0, stun: 0, score: -1, stars: 0, lives: hearts.length, next: 201, items: [], sparks: [] };
      spawn();
      health();
      score();
    }
    game.dataset.state = 'playing';
    $('#hud').hidden = false;
    canvas.focus({ preventScroll: true });
    canvas.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function updateMenu() {
    const over = game.dataset.state === 'over';
    $('#run-title').textContent = run.newBest ? text('Новый рекорд!', 'New high score!')
      : over ? text('Забег окончен', 'Run over') : text('Пауза', 'Paused');
    $('#run-caption').textContent = text(
      `Очки — ${run.score} · Звёзды — ${run.stars} · Рекорд — ${best}`,
      `Score ${run.score} · Stars ${run.stars} · Best ${best}`
    );
    start.querySelector('span').textContent = over ? text('Ещё раз', 'Play again') : text('Продолжить', 'Resume');
  }
  bind(() => {
    if (!run) return;
    health();
    if (game.dataset.state !== 'playing') updateMenu();
  });
  function stop(over = false) {
    if (game.dataset.state !== 'playing') return;
    cancelAnimationFrame(frame);
    run.newBest = over && run.score > best;
    if (run.newBest) {
      best = run.score;
      record.textContent = best;
      cityData.write('best', best);
    }
    game.dataset.state = over ? 'over' : 'paused';
    $('#hud').hidden = true;
    updateMenu();
    restart.hidden = over;
    if (over) {
      run.finishedAt = performance.now();
      scheduleGrooming();
    } else draw();
    if (game.contains(document.activeElement)) start.focus({ preventScroll: true });
  }
  start.onclick = () => play(game.dataset.state !== 'paused');
  restart.onclick = () => play(true);
  $('#pause').onclick = () => stop();
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.focus({ preventScroll: true });
    jump();
  };
  game.addEventListener('keydown', event => {
    if (event.code === 'KeyP' || event.key === 'Escape') {
      if (event.repeat) return;
      if (game.dataset.state === 'playing') stop();
      else if (game.dataset.state === 'paused' && event.code === 'KeyP') play(false);
    } else if (event.target === canvas && ['Space', 'ArrowUp', 'KeyW'].includes(event.code)) {
      event.preventDefault();
      if (!event.repeat) jump();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    scheduleGrooming();
  });
  reduced.addEventListener('change', scheduleGrooming);
  window.addEventListener('blur', () => stop());
  game.addEventListener('focusout', e => { if (e.relatedTarget && !game.contains(e.relatedTarget)) stop(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stop();
    scheduleGrooming();
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
})();
