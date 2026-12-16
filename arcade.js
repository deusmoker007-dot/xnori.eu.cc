(() => {
  const $ = selector => document.querySelector(selector);
  const { text, bind } = locale;
  const game = $('.game'), canvas = $('#run');
  const { c, box, line, oval, glow, sprite, gradient } = pixelSurface(canvas);
  const { progress, play: tone } = arcadeProfile;
  const start = $('.start'), restart = $('#restart'), points = $('#points');
  const record = $('#record'), lives = $('#lives');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const shortMenu = matchMedia('(max-width: 580px)');
  const round = Math.round, floor = 131;
  const ink = '#100e25';
  const stunDuration = .78;
  const games = {
    run: ['Нори на крыше', 'Nori on the Roof', 'Прыгай по крышам и собирай звёзды. Нажми пробел или коснись экрана дважды для двойного прыжка.', 'Jump across rooftops and collect stars. Press space or tap twice to double jump.'],
    stars: ['Звёздный дождь', 'Star Shower', 'Лови звёзды и уворачивайся от метеоритов. Двигайся стрелками или веди пальцем по крыше.', 'Catch stars and dodge meteors. Use the arrow keys or drag across the roof.'],
    clouds: ['Выше облаков', 'Above the Clouds', 'Нори прыгает сам. Направляй его влево и вправо стрелками или касанием.', 'Nori jumps on his own. Steer left and right with the arrow keys or a touch.']
  };
  const tabs = $('.game-tabs');
  const scoreForm = $('#score-form'), scoreName = $('#score-nickname'), scoreStatus = $('#score-status');
  const boardToggle = $('[aria-controls="leaderboard"]'), board = $('#leaderboard');
  const boardList = $('#leaderboard-list'), boardStatus = $('#leaderboard-status');
  let boardRequest = 0;
  async function loadLeaderboard() {
    const request = ++boardRequest, selectedMode = mode;
    boardStatus.textContent = text('Загружаем рекорды…', 'Loading records…');
    boardStatus.dataset.state = 'loading';
    boardList.replaceChildren();
    try {
      const response = await fetch(`${catalogApi}/scores?game=${encodeURIComponent(selectedMode)}`, { signal: AbortSignal.timeout(10000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Не удалось загрузить таблицу');
      if (request !== boardRequest || selectedMode !== mode) return;
      for (const entry of result.entries) {
        const row = document.createElement('li');
        const name = document.createElement('span'), value = document.createElement('strong');
        name.textContent = entry.nickname;
        value.textContent = entry.score.toLocaleString(document.documentElement.lang === 'en' ? 'en-US' : 'ru-RU');
        row.append(name, value);
        boardList.append(row);
      }
      boardStatus.textContent = result.entries.length ? '' : text('Здесь пока пусто — сыграй и поставь первый рекорд!', 'No records yet — play and set the first one!');
      boardStatus.dataset.state = result.entries.length ? '' : 'empty';
    } catch {
      if (request === boardRequest) {
        boardStatus.textContent = text('Не удалось загрузить таблицу рекордов. Проверь соединение и попробуй ещё раз.', 'Could not load the leaderboard. Check your connection and try again.');
        boardStatus.dataset.state = 'error';
      }
    }
  }
  let mode = 'run', best, mini, preview, idle = 0;
  const bestKey = () => mode === 'run' ? 'best' : 'best-' + mode;
  function selection() {
    const [ru, en, desc, info] = games[mode];
    canvas.setAttribute('aria-label', text(ru, en) + '. ' + text(desc, info));
    for (const button of tabs.children) {
      const [r, e] = games[button.dataset.mode];
      button.textContent = text(r, e);
      button.setAttribute('aria-pressed', button.dataset.mode === mode);
    }
    $('#leaderboard-title').textContent = text(ru, en);
    if (game.dataset.state !== 'ready') return;
    $('#run-title').textContent = text(ru, en);
    $('#run-caption').textContent = text(desc, info);
    start.querySelector('span').textContent = text('Играть', 'Play');
    best = Number(cityData.read(bestKey()));
    if (!Number.isSafeInteger(best) || best < 0) best = 0;
    record.textContent = best;
    if (boardToggle.getAttribute('aria-expanded') === 'true') loadLeaderboard();
  }
  for (const key of Object.keys(games)) {
    const button = document.createElement('button');
    button.dataset.mode = key;
      button.onclick = () => {
        if (key === mode) return;
        stop();
        mode = key;
        game.dataset.state = 'ready';
        restart.hidden = true;
        scoreForm.hidden = true;
        scoreStatus.textContent = '';
        scoreStatus.dataset.state = '';
        run = mini = null;
      selection();
      resize();
      scheduleGrooming();
    };
    tabs.append(button);
  }
  bind(selection);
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
  function obstacle(x, height, type) {
    const y = floor - height;
    if (type === 'gap') {
      box(x - 9, floor, 34, 25, '#332658');
      for (const edge of [x - 11, x + 25]) box(edge, floor, 2, 25, '#f1879d');
      return;
    }
    if (type === 'antenna') {
      box(x, floor - 6, 16, 6, ink); box(x + 7, y, 2, height, ink);
      for (let i = 4; i < height - 5; i += 6) box(x, y + i, 16, 2, '#c892c7');
      box(x + 6, y, 4, 3, '#ff606f'); return;
    }
    if (type === 'pipe') {
      box(x + 2, y, 12, height, '#381f50'); box(x + 4, y, 3, height, '#9a6197');
      box(x, y, 16, 4, '#ef929c'); return;
    }
    if (type === 'crate') {
      box(x, y, 16, height, '#6f354c');
      line(x, y, x + 14, floor - 2, '#ffae79', 2); line(x + 14, y, x, floor - 2, '#ffae79', 2);
      box(x, y, 16, 2, '#ffd592'); return;
    }
    box(x - 2, y, 20, height, ink);
    box(x, y + 2, 16, height - 2, '#964573');
    box(x, y + 4, 16, height - 5, '#52294f');
    box(x - 2, y, 20, 2, '#ff779b');
    for (let i = 0; i < 3; i++) line(x + i * 5, y + 8, x + 3 + i * 5, y + 4, '#ff9e79', 2);
    for (let i = y + 12; i < floor - 1; i += 3) box(x + 2, i, 12, 1, ink);
  }

  function cat(x, y, stride, leap, size = 1, dizzy = false) {
    const ink = arcadeProfile.fur;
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
    } else box(10, head - 2, 2, 3, ink === '#fff3ea' ? '#282047' : '#ffdf7d');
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
    const ink = arcadeProfile.fur;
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
    if (!['over', 'ready'].includes(game.dataset.state) || !w) return;
    draw();
    if (visible && !document.hidden && !reduced.matches) groomingTimer = setInterval(() => { idle += window.effectQuality?.isLow() ? .16 : .08; draw(); }, window.effectQuality?.isLow() ? 160 : 80);
  }

  function draw() {
    if (game.dataset.state === 'over') return drawGrooming();
    if (mode !== 'run') return (mini || preview).draw();
    if (game.dataset.state === 'ready') {
      scene(0);
      const x = round(w * (mobile ? .66 : .69));
      const y = mobile ? 121 : 103;
      obstacle(x - 2, 15);
      c.save();
      c.translate(x, y);
      c.rotate(-.12 + .04 * Math.sin(idle * 2));
      c.translate(0, Math.sin(idle * 2) * 3);
      cat(0, 0, 1.75 + Math.sin(idle * 3), idle % 7 < 5, mobile ? 1 : 2);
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
      const y = floor - item.height;
      if (!item.star) obstacle(x - 8, item.height, item.type);
      else sparkle(x, y);
    }
    if (run.stun) drawStun();
    else {
      oval(playerX, floor + 1, 12, 1, '#30123d99');
      c.save();
      c.translate(playerX, round(floor - run.height));
    cat(0, 0, run.distance / 6.4, run.height > 0);
      c.restore();
    }
    for (const p of run.sparks) box(p.x, p.y, p.size, p.size, p.color);
  }

  function buildings() {
    towers = [skyline(false), skyline(true)];
  }
  function createMini(state) {
    return miniGame(mode, state, w, { box, oval, line, cat, sparkle, glow, scene, gradient, health });
  }
  function resize() {
    if (!canvas.clientHeight) return;
    if (!mini || game.dataset.state === 'over') w = canvas.width = Math.max(138, round(canvas.clientWidth * 156 / canvas.clientHeight));
    mobile = shortMenu.matches || canvas.clientWidth < 540;
    playerX = Math.max(33, Math.min(90, round(w * .21)));
    sky = backdrop();
    buildings();
    if (mode !== 'run' && !mini) preview = createMini({});
    draw();
  }
  window.addEventListener('nori-outfit', () => { if (w) draw(); });
  function spawn() {
    while (run.next < run.distance + w + 50) {
      const at = run.next, high = run.next > 600 && Math.random() < .32;
      const type = ['vent', 'crate', 'antenna', 'pipe'][Math.floor(Math.random() * 4)];
      run.items.push({ at, type, height: high ? 24 : 16 });
      for (let i = -1; i <= 1; i++) {
        run.items.push({ at: at + i * 21, height: (high ? 75 : 50) - i * i * 9, star: true });
      }
      run.next += 168 + Math.random() * 92;
    }
  }
  function burst(x, y, color, size = 2) {
    if (reduced.matches || window.effectQuality?.isLow()) return;
    for (let i = 0; i < 9; i++) {
      run.sparks.push({ x, y, color, size, dx: Math.random() * 100 - 75, dy: -Math.random() * 90, time: .35 });
    }
  }
  function jump() {
    if (game.dataset.state !== 'playing' || run.stun || run.jumps >= 2) return;
    launch();
  }
  function launch() {
    run.v = 248;
    run.jumps++;
    if (run.jumps === 2) progress('double');
    tone('jump');
    burst(playerX, floor - run.height - 1, '#dcc1ff');
  }
  function score() {
    const value = mode === 'run' ? Math.floor(run.distance / 10) + run.stars * 20 : run.bonus;
    if (value !== run.score) {
      run.score = value;
      points.textContent = value;
      if (!run.hurt && value >= 1000 && !run.clean) { progress('clean', value); run.clean = true; }
      if (value >= 10000 && !run.marathon) { progress('score', value); run.marathon = true; }
    }
  }
  function health() {
    lives.setAttribute('aria-label', text(`Жизней осталось ${run.lives}`, `Lives left: ${run.lives}`));
    hearts.forEach((heart, i) => heart.classList.toggle('lost', i >= run.lives));
  }
  function update(dt) {
    run.age += dt;
    if (mini) { mini.update(dt); score(); return; }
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
      let dx = item.at - run.distance;
      if (dx < -playerX - 20) return false;
      if (stunned || run.stun) return true;
      if (item.star) {
        if (Math.abs(dx) < 14 && Math.abs(run.height + 11 - item.height) < 15) {
          run.stars++;
          progress('stars');
          tone('star');
          burst(playerX + dx, floor - item.height, '#ffe581');
          return false;
        }
      } else if (!item.hit && Math.abs(dx) < 16 && run.height < item.height - 2) {
        item.hit = true;
        run.hurt = true;
        tone('hit');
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
    arcadeProfile.wake();
    clearInterval(groomingTimer);
    if (reset) {
      if (!w || game.dataset.state === 'over') resize();
      run = { distance: 0, height: 0, v: 0, jumps: 0, stun: 0, score: -1, stars: 0, lives: hearts.length, next: 201, items: [], sparks: [], age: 0, bonus: 0 };
      scoreForm.hidden = true;
      scoreStatus.textContent = '';
      scoreStatus.dataset.state = '';
      scoreName.value = '';
      scoreName.disabled = false;
      scoreForm.querySelector('button[type=submit]').disabled = false;
      delete scoreForm.dataset.saved;
      mini = mode === 'run' ? null : createMini(run);
      if (!mini) spawn();
      progress('plays');
      if (new Date().getHours() < 6) progress('night', 1);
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
      : over ? text('Игра окончена', 'Game over') : text('Пауза', 'Paused');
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
    for (const key of ['left', 'right', 'up', 'down']) mini?.key(key, false);
    progress('score', run.score);
    if (!run.hurt) progress('clean', run.score);
    arcadeProfile.render();
    run.newBest = over && run.score > best;
    if (run.newBest) {
      best = run.score;
      record.textContent = best;
      cityData.write(bestKey(), best);
      tone('best');
    }
    game.dataset.state = over ? 'over' : 'paused';
    $('#hud').hidden = true;
    updateMenu();
    restart.hidden = over;
    scoreForm.hidden = !over;
    scoreStatus.textContent = '';
    scoreStatus.dataset.state = '';
    if (over) {
      run.finishedAt = performance.now();
      scheduleGrooming();
    } else draw();
    if (game.contains(document.activeElement)) start.focus({ preventScroll: true });
  }
  start.onclick = () => play(game.dataset.state !== 'paused');
  restart.onclick = () => play(true);
  boardToggle.addEventListener('click', () => {
    if (boardToggle.getAttribute('aria-expanded') === 'true') loadLeaderboard();
  });
  scoreForm.addEventListener('submit', async event => {
    event.preventDefault();
    const nickname = scoreName.value.trim().normalize('NFC');
    const submittedMode = mode, submittedScore = run?.score;
    const submit = scoreForm.querySelector('button[type=submit]');
    submit.disabled = true;
    scoreStatus.textContent = text('Сохраняем…', 'Saving…');
    scoreStatus.dataset.state = 'loading';
    let saved = false;
    try {
      const response = await fetch(`${catalogApi}/scores`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({game:submittedMode,nickname,score:submittedScore}),
        signal: AbortSignal.timeout(10000)
      });
      const result = await response.json();
      if (!response.ok) throw Object.assign(new Error(result.error || 'Не удалось сохранить'), {status:response.status});
      scoreStatus.textContent = text(`Рекорд сохранён! Место в таблице: ${result.rank}.`, `Record saved! Leaderboard place: ${result.rank}.`);
      scoreStatus.dataset.state = 'success';
      scoreName.disabled = true;
      saved = true;
      scoreForm.dataset.saved = 'true';
      if (boardToggle.getAttribute('aria-expanded') === 'true') loadLeaderboard();
    } catch (error) {
      scoreStatus.textContent = error.status === 409
        ? text('Результат пока не попал в десятку лучших.', 'This score did not make the top ten yet.')
        : error.status === 429
          ? text('Слишком много попыток. Попробуй позже.', 'Too many attempts. Try again later.')
          : error.message && error.status
            ? error.message
            : text('Не удалось связаться с таблицей рекордов.', 'Could not reach the leaderboard.');
      scoreStatus.dataset.state = 'error';
    } finally {
      submit.disabled = saved;
    }
  });
  $('#pause').onclick = () => stop();
  canvas.onpointerdown = e => {
    if (e.button !== 0 || game.dataset.state !== 'playing') return;
    canvas.focus({ preventScroll: true });
    if (!mini) return jump();
    canvas.setPointerCapture(e.pointerId);
    mini.pointer(e.offsetX * w / canvas.clientWidth, e.offsetY * 156 / canvas.clientHeight);
  };
  canvas.onpointermove = e => {
    if (game.dataset.state === 'playing' && e.buttons) mini?.drag?.(e.offsetX * w / canvas.clientWidth);
  };
  const keys = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'action' };
  game.addEventListener('keyup', e => { if (keys[e.code]) mini?.key(keys[e.code], false); });
  game.addEventListener('keydown', event => {
    if (event.code === 'KeyP' || event.key === 'Escape') {
      if (event.repeat) return;
      if (game.dataset.state === 'playing') stop();
      else if (game.dataset.state === 'paused' && event.code === 'KeyP') play(false);
    } else if (event.target === canvas && keys[event.code]) {
      event.preventDefault();
      if (event.repeat || game.dataset.state !== 'playing') return;
      if (mini) mini.key(keys[event.code], true);
      else if (['action', 'up'].includes(keys[event.code])) jump();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    scheduleGrooming();
  });
  reduced.addEventListener('change', scheduleGrooming);
  window.addEventListener('blur', () => stop());
  game.addEventListener('focusout', e => { if (e.relatedTarget && !game.contains(e.relatedTarget) && e.relatedTarget !== $('#game-sound')) stop(); });
  $('#game-sound').addEventListener('click', () => { if (game.dataset.state === 'playing') canvas.focus({ preventScroll: true }); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stop();
    scheduleGrooming();
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
})();
