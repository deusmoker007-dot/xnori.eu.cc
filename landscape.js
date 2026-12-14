// All distances in the scene are in sprite pixels. Layers are painted once per resize.
(() => {
  const sky = document.querySelector('#sky');
  const pet = document.querySelector('#cat');
  const chase = document.querySelector('#chase');
  const sign = document.querySelector('#billboard');
  const buttons = [...document.querySelectorAll('[data-sky]')];
  const saved = cityData.read('weather');
  let weather = buttons.find(b => b.dataset.sky === saved)?.dataset.sky || 'sunset';
  const screen = sky.getContext('2d', { alpha: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 740px)');
  const round = Math.round;
  let w, h, top, total, scale, compact, seed, c, layers, catX, roof, stars, lights;
  let visible = false, frame, lastFrame = 0, petTime = -Infinity, petCount = 0;
  let pointer = 0, shift = 0, drops;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const int = (a, b) => Math.floor(random() * (b - a + 1)) + a;
  const pick = colors => colors[int(0, colors.length - 1)];
  const X = fraction => round(w * fraction);
  const Y = fraction => round(h * fraction);

  function box(x, y, width, height, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(width), round(height));
  }

  function line(x1, y1, x2, y2, color, size = 1) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) {
      box(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, size, size, color);
    }
  }

  function oval(x, y, rx, ry, color) {
    for (let i = -ry; i <= ry; i++) {
      const dx = round(rx * Math.sqrt(1 - i * i / (ry + .2) ** 2));
      box(x - dx, y + i, dx * 2 + 1, 1, color);
    }
  }

  function gradient(y, height, colors) {
    const g = c.createLinearGradient(0, y, 0, y + height);
    colors.forEach(([stop, color]) => g.addColorStop(stop, color));
    return g;
  }

  function haze(x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    box(x - radius, y - radius, radius * 2, radius * 2, g);
  }

  function layer(draw) {
    const image = document.createElement('canvas');
    image.width = w + 20;
    image.height = total;
    c = image.getContext('2d');
    c.translate(10, top);
    draw();
    return image;
  }

  function cloud(cx, cy, width, height, colors) {
    const banks = [];
    for (let i = 0; i < width; i += int(2, 6)) {
      const bump = Math.sin(Math.PI * i / width);
      banks.push([round(cx + i - width / 2), cy - round(bump * height * (.28 + random() * .48)), int(4, 13), Math.max(1, round(height * random() * bump * .65))]);
    }
    for (let n = 0; n < colors.length; n++) {
      const delta = n * Math.max(1, round(height / 6));
      for (const [x, y, rx, ry] of banks) {
        oval(x, y - delta, rx, ry, colors[n]);
        box(x - rx, y - delta, rx * 2, cy - y, colors[n]);
      }
    }
    for (let j = 0; j < width / 5; j++) {
      box(cx + int(-width * .65, width * .55), cy + int(-height, 4), int(3, 22), 1, pick(colors));
    }
  }

  function moon(x, y, radius) {
    const cold = weather !== 'sunset';
    haze(x, y, radius * 4.1, cold ? '#8ec6ff62' : '#ff9cc472');
    haze(x, y, radius * 2.15, cold ? '#bcdaff77' : '#ffc9bd7a');
    oval(x, y, radius + 2, radius + 2, '#ffdbb538');
    oval(x, y, radius, radius, '#fff8d3');
    oval(x + 1, y + 1, radius - 1, radius - 1, gradient(y - radius, radius * 2, [[0, '#fff9ec'], [1, cold ? '#b3d5ff' : '#ffceb9']]));
    for (let j = 0; j < 29; j++) {
      const angle = random() * Math.PI * 2;
      const r = (.42 + .45 * random()) * radius;
      const px = round(x + Math.cos(angle) * r), py = round(y + Math.sin(angle) * r);
      if (px < x && py < y) continue;
      const a = int(1, Math.max(1, round(radius / 6)));
      oval(px, py, a, Math.max(1, a - 1), cold ? '#87a5fa55' : '#f7b4aa55');
      box(px - a - 1, py + 1, 2, 1, '#fff1c9aa');
    }
  }

  function space() {
    const mx = X(compact ? .57 : .755), my = Y(compact ? .30 : .263);
    const r = Y(compact ? .094 : .104);
    box(-10, -top, w + 20, total, '#111022');
    const skies = {
      sunset: ['#17163a', '#322364', '#593995', '#9354b5', '#d972ae', '#fc9992', '#ffb593', '#ae5e91'],
      night: ['#080c26', '#131441', '#161c60', '#30308c', '#5147a5', '#8159c0', '#e38ab9', '#433082'],
      rain: ['#0c1126', '#181d3b', '#25345c', '#354b77', '#54719d', '#7b92c4', '#93b3d3', '#534e91'],
      snow: ['#111435', '#203069', '#2d5487', '#448ca2', '#8fd8dd', '#9cbeeb', '#ffdeea', '#615a99'],
    };
    const warm = weather === 'sunset';
    const stops = [0, .16, .32, .49, .61, .72, .81, 1];
    box(-10, 0, w + 20, h, gradient(0, h, stops.map((p, i) => [p, skies[weather][i]])));
    haze(mx, Y(.64), Y(.5), warm ? '#ff758c75' : '#6ac1ff48');
    for (let k = 0; k < w * .75; k++) {
      const x = int(0, w), y = int(-top, Y(.57));
      if (Math.hypot(x - mx, y - my) < r + 1) continue;
      const color = pick(['#f9d3fa', '#9d9ff8', '#a69aee', '#ffeece', '#e3cefd']);
      box(x, y, 1, 1, color + pick(['77', 'aa', 'ff', '55']));
      if (random() < .09 && y > 0) stars.push({ x, y, phase: random() * 7, color });
    }
    for (let i = 0; i < 55; i++) {
      const x = int(0, w), y = int(Y(.4), Y(.69));
      box(x, y, int(6, 60), int(1, 2), pick(warm ? ['#fda7c844', '#a369c955', '#ffb6c533'] : ['#70a3ef33', '#617abe40']));
    }
    moon(mx, my, r);
    if (weather === 'rain') box(-10, 0, w + 20, h, '#16224888');
    const high = warm ? ['#aa64ba', '#8751af', '#62429b', '#533a90'] : ['#6561a9', '#464482', '#2c366f', '#232960'];
    const dusk = warm ? ['#f594af', '#ce6daf', '#b460b5', '#a556ab'] : ['#8784c3', '#7265b0', '#4a519a', '#444388'];
    cloud(mx - Y(.12), my + r - 2, Y(.27), 2, warm ? ['#ffd1cd', '#f0a0bd'] : ['#afc7ff', '#7186d6']);
    cloud(mx + Y(.21), my + r - 5, Y(.32), 3, warm ? ['#f098bd', '#d47bbe'] : ['#7584db', '#5155a5']);
    cloud(X(.96), Y(.36), X(.2), Y(.051), high);
    cloud(X(compact ? .07 : .43), Y(.38), X(.28), Y(.055), high);
    cloud(mx - Y(.28), Y(.52), Y(.36), Y(.022), dusk);
    cloud(mx + Y(.38), Y(.50), Y(.39), Y(.037), dusk);
    cloud(mx - Y(.52), Y(.6), Y(.7), Y(.043), dusk);
    cloud(mx + Y(.23), Y(.635), Y(.37), Y(.019), warm ? ['#ffb097', '#ee87a3'] : ['#98b4fa', '#7280da']);
    for (let j = 0; j < 28; j++) {
      box(mx + int(-h, h), int(Y(.54), Y(.72)), int(9, 42), 1, warm ? '#ffc9b36e' : '#a3c0ff5e');
    }
  }

  // Small overlapping silhouettes give the distant city a softer edge.
  function distant() {
    for (let row = 0; row < 3; row++) {
      for (let x = -10; x < w + 10;) {
        const bw = int(3, 12) + row * 2;
        const valley = Math.min(1, Math.abs(x / w - (compact ? .55 : .73)) * 4);
        const y = round(h * (.70 + row * .055 - valley * .10 - random() * .115));
        const color = pick(weather === 'sunset'
          ? [['#9b59a4', '#ae61a4', '#a65da5'], ['#804b99', '#754693', '#8b5099'], ['#533578', '#674187', '#55357b']][row]
          : [['#5959aa', '#585a9b'], ['#414384', '#464883'], ['#383772', '#332f6a']][row]);
        box(x, y, bw, h - y, color);
        box(x + 1, y - int(1, 4), Math.max(1, bw - 3), 5, color);
        if (random() < .45) box(x + 2, y - 9, 1, 10, color);
        for (let yy = y + 2; yy < Y(.87); yy += 3) {
          if (random() < .34) box(x + int(0, bw - 3), yy, int(1, 3), 1, pick(['#ffb09d99', '#d689c399', '#ff949eaa']));
        }
        x += bw + int(-1, 1);
      }
    }
  }

  function beacon(x, y) {
    lights.push({ x, y, phase: random() * 6 });
    box(x, y, 1, 1, '#ff577d');
  }

  function tower(x, y, bw, type, color, litSide, neon) {
    const height = h - y, outer = round(bw * .32), edge = x < X(.7) ? x + bw - outer : x;
    box(x, y, bw, height, color);
    box(edge, y, outer, height, litSide);
    box(edge, y, outer, 1, '#ec85b488');
    const roofColor = pick([color, litSide]);
    box(x + 2, y - 3, bw - 6, 3, color);
    box(x + 4, y - 5, Math.floor(bw / 3), 4, roofColor);
    if (type > 0) {
      const dx = x + round(bw * .35);
      const length = int(8, 19);
      box(dx, y - length, 1, length, color);
      box(dx + 4, y - length + 5, 1, length, color);
      box(dx - 1, y - 7, 3, 6, color);
      beacon(dx, y - length);
    }
    if (type === 2) {
      const spire = x + Math.floor(bw / 2);
      box(x + 3, y - 10, bw - 7, 10, color);
      box(x + 6, y - 15, bw - 12, 6, litSide);
      box(spire - 2, y - 21, 5, 8, color);
      box(spire, y - 32, 1, 16, color);
      for (let i = 0; i < 3; i++) box(x + 4, y - 9 + i * 3, bw - 9, 1, neon);
      box(spire, y - 28, 1, 13, neon);
      box(x + bw - 4, y - 7, 1, height * .57, neon);
      haze(spire, y - 8, 17, neon + '47');
      beacon(spire, y - 32);
    }
    const ww = pick([1, 2, 2, 3]), wh = pick([1, 2]), gap = int(2, 4);
    for (let yy = y + 3; yy < h; yy += wh + gap) {
      const active = random() < .31;
      for (let xx = x + 2; xx < x + bw - ww; xx += ww + 2) {
        if (random() < .3) continue;
        const tint = pick([neon, '#ff9e89', '#daa3ff', '#9483ef']);
        box(xx, yy, ww, wh, random() < (active ? .62 : .14) ? tint : '#9a79db32');
      }
    }
    if (type === 3 || type === 2) {
      const strip = x + (edge === x ? 2 : bw - 6);
      const len = round(height * .32);
      box(strip, y + 2, 2, len, neon);
      box(strip + 3, y + 2, 1, len - 3, neon + '99');
      for (let dy = 2; dy < len; dy += 6) haze(strip, y + dy, 8, neon + '47');
    }
    if (type === 4) {
      const sign = x + bw - 5;
      box(sign, y + 5, 9, 30, '#251438');
      box(sign + 1, y + 6, 7, 28, neon);
      for (let yy = y + 8; yy < y + 32; yy += 6) {
        box(sign + 2, yy, 5, 1, '#ffdfd1');
        box(sign + int(2, 4), yy + 2, 3, 1, '#ffdfd1');
        box(sign + int(3, 5), yy - 1, 1, 5, '#ffefdd');
      }
      haze(sign + 4, y + 15, 15, neon + '55');
    }
  }

  function city() {
    const a = compact ? .19 : .566, b = compact ? .83 : .878;
    const far = ['#392665', '#633880'], near = ['#221c45', '#392863'];
    tower(X(a) - 22, Y(.48), 19, 1, ...far, '#ff89b5');
    tower(X(a), Y(.398), 23, 2, ...far, '#ff7ca8');
    tower(X(a) + 24, Y(.54), 14, 3, ...far, '#ffc693');
    tower(X(b) - 22, Y(.535), 17, 3, ...far, '#94c2ff');
    tower(X(b), Y(.415), 22, 1, ...far, '#ff93d9');
    tower(X(b) + 22, Y(.27), 30, 3, ...far, '#e271df');
    for (let x = -9; x < w + 6;) {
      const distance = Math.min(1, Math.abs(x / w - (compact ? .56 : .71)) * 5);
      const y = round(h * (.82 - distance * .18 - random() * .088));
      const bw = int(10, 23);
      tower(x, y, bw, pick([0, 0, 1, 1, 3]), '#37235b', '#502f74', pick(['#b683ff', '#ff90ac', '#89c5ef']));
      x += bw + int(1, 5);
    }
    if (!compact) {
      tower(X(.466), Y(.4), 26, 1, ...near, '#9785ff');
      tower(X(.514), Y(.54), 26, 4, ...near, '#ea60b2');
      tower(X(.555), Y(.69), 17, 3, ...near, '#8873fb');
    }
    tower(X(b) - 9, Y(.61), 25, 4, ...near, '#fc6397');
    tower(X(b) + 20, Y(.47), 25, 3, ...near, '#bd79ff');
    for (let x = -10; x < w; ) {
      const bw = int(17, 36);
      const y = Y(.79) + int(-10, 12);
      tower(x, y, bw, pick([0, 0, 1]), '#1b183d', '#2b2153', '#c979df');
      x += bw + int(0, 8);
    }
  }

  function cable(x0, y0, x1, y1, sag, color) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0);
      box(x, y0 + t * (y1 - y0) + 4 * sag * t * (1 - t), 1, 1, color);
    }
  }

  function pole(px, y) {
    const ink = '#100e27';
    box(px, y - 8, 4, h, ink);
    box(px, y - 8, 1, h, '#30204c');
    for (const [dy, span] of [[0, 16], [10, 12], [28, 10]]) {
      box(px - span, y + dy, span * 2 + 4, 2, ink);
      for (const dx of [-span + 2, -span + 6, span - 3, span + 1]) {
        box(px + dx, y + dy - 4, 1, 4, ink);
        box(px + dx - 1, y + dy - 3, 3, 2, ink);
      }
    }
    line(px - 11, y, px, y + 14, ink);
    line(px + 14, y, px + 3, y + 14, ink);
    box(px - 5, y + 19, 12, 8, ink);
    box(px - 5, y + 20, 1, 6, '#634585');
    box(px + 5, y + 36, 6, 13, ink);
    for (let j = 0; j < 2; j++) {
      cable(px + 6, y + j * 11, w + 10, y - 18 + j * 13, 4, ink);
      cable(px - X(.315), -18 - 7 * j, px - 13 + j * 4, y + j * 10 - 2, Y(.091) + j * 2, ink);
      cable(px - X(.19), -16, px + 3, y + j * 14, Y(.082), ink);
    }
    cable(px - X(.097), Y(.63), px, y + 28, 11, ink);
    cable(px - X(.148), Y(.81), px, y + 38, 16, ink);
    cable(px, y + 25, w + 10, y + 55, 5, ink);
  }

  function leaves(cx, cy, width, height) {
    for (let j = 0; j < width; j++) {
      const x = cx + int(-width, width), y = cy - int(2, height);
      const dx = int(-9, 9);
      line(x, cy, x + dx, y, '#100f27');
      for (let k = 0; k < 4; k++) {
        const px = x + dx * (k / 4), py = cy + (y - cy) * (k / 4);
        const leaf = pick(['#191536', '#100f27', '#22193f', '#38215a']);
        line(px, py, px + int(-6, 6), py - int(1, 6), leaf, 2);
      }
      if (random() < .28) {
        box(x + dx - 1, y, 3, 2, '#8c54c6');
        box(x + dx + 1, y - 1, 1, 1, '#ff98de');
      }
    }
  }

  function foreground() {
    const shade = '#0d0d19';
    pole(X(compact ? .95 : .947), Y(.146));
    const rail = X(compact ? .02 : .39), low = roof + 7;
    const end = catX - (compact ? 14 : 34);
    box(rail, low - 21, end - rail, 2, '#16132d');
    box(rail, low - 12, end - rail, 1, '#221737');
    for (let x = end; x > rail; x -= 25) {
      box(x, low - 22, 2, 23, '#121027');
      box(x, low - 22, 2, 1, '#ad75bf');
    }
    box(-10, low, w + 20, 32, shade);
    box(-10, low, w + 20, 2, '#292042');
    const left = catX - (compact ? 19 : 45);
    box(left + 1, roof, w - left + 12, h - roof + 1, shade);
    box(left, roof, w - left + 10, 5, '#1d1737');
    box(left, roof, w - left + 10, 1, '#aa629d');
    box(left, roof + 1, w - left + 10, 1, '#56316d');
    for (let x = left; x < w; x += int(2, 6)) {
      box(x, roof + int(0, 6), int(1, 6), 1, pick(['#373059', '#1c1834', '#0e0e1e']));
    }
    leaves(X(.97), roof, X(.09), 20);
    leaves(X(.90), roof + 3, 16, 11);
    leaves(X(compact ? .09 : .47), low + 2, X(.105), 14);
    leaves(left - 10, low + 2, 14, 12);
    if (weather === 'snow') {
      box(left, roof - 1, w - left, 2, '#b5c7ff');
      for (let x = left; x < w; x += int(3, 11)) box(x, roof - 2, int(2, 8), 1, '#d8e7ff');
    }
  }

  function sittingCat(now, age) {
    const x = catX, y = roof, ink = '#0c0b1c';
    const swish = reduced.matches ? 0 : Math.sin(now / 520) * (age < 1200 ? 4 : 2);
    // Tail curls over the front edge of the roof.
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      box(x + 6 + i - Math.max(0, i - 16) * 1.25, y - 3 + 10 * t * t + swish * t, 4, 3, ink);
    }
    oval(x + 1, y - 5, 10, 5, ink);
    oval(x, y - 10, 8, 10, ink);
    box(x - 6, y - 21, 12, 13, ink);
    const lift = age < 550 ? 1 : 0;
    const hy = y - 26 - lift;
    oval(x - 1, hy + 3, 9, 7, ink);
    for (let j = 0; j < 8; j++) {
      box(x - 9, hy - 7 + j, j + 1, 1, ink);
      box(x + 6 - j, hy - 7 + j, j + 1, 1, ink);
    }
    box(x - 9, hy - 7, 1, 7, '#a267ae');
    box(x + 6, hy - 7, 1, 7, '#f496a0');
    box(x + 8, hy + 2, 1, 4, '#ec8ea5');
    box(x + 7, y - 15, 1, 4, '#b96c98');
    box(x + 8, y - 11, 1, 4, '#774879');
    box(x - 7, hy + 9, 13, 1, '#913862');
    box(x + 3, hy + 9, 4, 1, '#ef546c');
    if (age < 1500) {
      const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
      const float = reduced.matches ? 0 : age / 85;
      c.globalAlpha = Math.min(1, (1500 - age) / 400);
      heart.forEach((row, j) => [...row].forEach((bit, i) => {
        if (bit === '1') box(x - 4 + i, hy - 18 + j - float, 1, 1, '#ff769f');
      }));
      c.globalAlpha = 1;
    }
  }

  function runningCat(progress, returning) {
    const ink = '#0c0b1c';
    const stride = progress * Math.PI * 2 * (returning ? 7 : 5);
    const reach = Math.sin(stride) * (returning ? 4 : 8);
    const jump = !returning && progress < .28 ? 11 * Math.sin(Math.PI * progress / .28) : 0;
    const distance = returning ? 1 - progress : progress;
    const x = catX + (w + 44 - catX) * distance * (.6 + .4 * distance);
    const y = -10 - round(Math.cos(stride * 2) * 1.5);
    c.save();
    c.translate(round(x), roof - round(jump));
    if (returning) c.scale(-1, 1);

    for (let i = 0; i < 20; i++) {
      const curl = Math.sin(stride - i / 5) * i / 5;
      box(-9 - i, y - 3 - i * (returning ? .75 : .23) + curl, 3, 3, ink);
    }
    for (const side of [-1, 1]) {
      const hip = 8 * side;
      for (const step of [-1, 1]) {
        const paw = round(hip + step * reach);
        const lift = round(Math.max(0, Math.cos(stride) * step * side) * 4);
        line(hip, y, paw, -3 - lift, ink, 3);
        box(paw, -2 - lift, 5, 2, ink);
      }
    }
    oval(0, y, 13, 6, ink);
    oval(12, y - 6, 8, 7, ink);
    for (let i = 0; i < 7; i++) {
      box(6, y - 17 + i, i + 1, 1, ink);
      box(17 - i, y - 17 + i, i + 1, 1, ink);
    }
    box(6, y - 17, 1, 7, '#a267ae');
    box(17, y - 17, 1, 7, '#f496a0');
    box(20, y - 6, 2, 3, ink);
    box(16, y - 8, 2, 2, '#ffe6a3');
    line(6, y - 8, 12, y, '#ef546c');
    c.restore();
  }

  function cat(now, age) {
    if (!pet.disabled) return sittingCat(now, age);
    const takeoff = 350, offscreen = 1500, returnAt = 5000, home = 7000;
    const hideChase = age < 1000 || age >= returnAt + 600;
    if (chase.hidden !== hideChase) chase.hidden = hideChase;
    if (age < takeoff) {
      sittingCat(now, Infinity);
      box(catX - 2, roof - 51, 5, 14, '#281633');
      box(catX - 1, roof - 50, 3, 7, '#ffe597');
      box(catX - 1, roof - 41, 3, 3, '#ffe597');
    } else if (age >= home) {
      pet.disabled = false;
      sittingCat(now, age);
    } else if (!reduced.matches && age < offscreen) {
      runningCat((age - takeoff) / (offscreen - takeoff), false);
    } else if (!reduced.matches && age >= returnAt) {
      runningCat((age - returnAt) / (home - returnAt), true);
    }
  }

  function precipitation(time) {
    const snow = weather === 'snow';
    for (const drop of drops) {
      const y = (drop.y + time * drop.speed) % (h + 10) - 8;
      const x = drop.x + (snow ? Math.sin(time / 670 + drop.phase) * 6 : -y * .28);
      if (snow) box(x, y, drop.size, drop.size, drop.color);
      else line(x, y, x - 1, y + drop.size * 3, drop.color);
    }
  }

  function shade() {
    const g = c.createLinearGradient(0, 0, w, 0);
    for (const [stop, color] of [[0,'#100f22fa'],[.23,'#100f22ed'],[.35,'#100f22d9'],[.47,'#100f226e'],[.61,'#100f2200']]) {
      g.addColorStop(stop, color);
    }
    if (compact) {
      box(-10, -1, w + 20, Y(.32), gradient(-1, Y(.32), [[0,'#111022'], [1,'#11102200']]));
    } else {
      box(-10, 0, w + 20, h, g);
    }
    box(-10, Y(.935), w + 20, Y(.07), gradient(Y(.935), Y(.065), [[0, '#0d0d1900'], [1, '#0d0d19']]));
  }

  function glints(now) {
    for (const { x, y, phase, color } of stars) {
      const a = Math.sin(now / 850 + phase);
      if (a < -.2) continue;
      c.globalAlpha = .2 + .65 * a;
      box(x - 1, y, 3, 1, color);
      box(x, y - 1, 1, 3, color);
    }
    c.globalAlpha = 1;
    const t = ((now + 900) % 8900) / 1650;
    if (t > 1) return;
    const x = X(compact ? .55 : .69) - t * Y(.4), y = Y(.066 + t * .22);
    for (let j = 0; j < 25; j++) {
      c.globalAlpha = Math.sin(t * Math.PI) * (1 - j / 25);
      box(x + j, y - j * .55, 1, 1, '#ffe5ff');
    }
    c.globalAlpha = 1;
  }

  function paint(now) {
    const time = reduced.matches ? 0 : now;
    const oldShift = round(shift * .6);
    shift += (pointer - shift) * .16;
    if (round(shift * .6) !== oldShift) sign.style.translate = `${round(shift * .6) * scale}px 0`;
    c = screen;
    c.setTransform(1, 0, 0, 1, 0, top);
    c.drawImage(layers.space, -10, -top);
    if (weather !== 'rain') glints(time);
    c.drawImage(layers.far, -10 + round(shift * .32), -top);
    if (weather === 'rain') box(0, 0, w, h, '#3d597442');
    c.drawImage(layers.city, -10 + round(shift * .6), -top);
    for (const { x, y, phase } of lights) {
      if (Math.sin(time / 480 + phase) > .48) {
        const px = x + round(shift * .6);
        haze(px, y, 4, '#fa416b77');
        box(px, y, 1, 1, '#ffadb8');
      }
    }
    if (drops.length) precipitation(time);
    c.drawImage(layers.front, -10 + round(shift), -top);
    c.translate(round(shift), 0);
    cat(time, now - petTime);
    c.translate(-round(shift), 0);
    c.drawImage(layers.fade, -10, -top);
  }

  function tick(now) {
    frame = null;
    if (!visible || document.hidden) return;
    if (now - lastFrame > 48) {
      paint(now);
      lastFrame = now;
    }
    if (!reduced.matches || pet.disabled || now - petTime < 1600) frame = requestAnimationFrame(tick);
  }

  function resume() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function setup() {
    const { clientWidth: width, clientHeight: height } = sky;
    compact = mobile.matches;
    scale = compact ? Math.max(1.45, Math.min(2, width / 240)) : Math.max(1.95, height / 224);
    w = sky.width = round(width / scale);
    total = sky.height = round(height / scale);
    h = compact ? round(Math.min(366, Math.max(278, width * .70)) / scale) : total;
    top = total - h;
    roof = Y(.912);
    catX = X(compact ? .57 : .71);
    seed = 814;
    stars = [];
    lights = [];
    layers = { space: layer(space), far: layer(distant), city: layer(city), front: layer(foreground), fade: layer(shade) };
    drops = [];
    if (weather === 'night') {
      for (let i = 0; i < w / 3; i++) stars.push({ x: int(0, w), y: int(0, Y(.51)), phase: random() * 7, color: '#aeccff' });
    } else if (weather === 'rain' || weather === 'snow') {
      const snow = weather === 'snow';
      for (let i = 0; i < w * (snow ? .43 : .78); i++) {
        const size = random() < .15 ? 2 : 1;
        drops.push({ x: int(0, w + (snow ? 0 : h * .28)), y: int(0, h), phase: random() * 6, size,
          speed: (snow ? .01 : .15) * (size + random()), color: snow ? pick(['#f0f8ffbf', '#cceaff80']) : '#b5d9ff55' });
      }
    }
    Object.assign(sign.style, {
      left: `${(X(compact ? .19 : .566) + 1) * scale}px`, top: `${(top + Y(.398) + 7) * scale}px`,
      width: `${round(scale * 21)}px`, translate: `${round(shift * .6) * scale}px 0`,
    });
    chase.style.left = `${catX * scale}px`;
    chase.style.top = `${(top + roof - 14) * scale}px`;
    Object.assign(pet.style, {
      width: `${40 * scale}px`, height: `${39 * scale}px`,
      left: `${(catX - 15) * scale}px`, top: `${(top + roof - 37) * scale}px`,
    });
    paint(performance.now());
    resume();
  }

  function setWeather(next) {
    weather = next;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.sky === weather));
  }
  setWeather(weather);
  buttons.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.sky === weather) return;
    setWeather(button.dataset.sky);
    cityData.write('weather', weather);
    setup();
  }));

  pet.addEventListener('click', () => {
    const now = performance.now();
    petCount = now - petTime < 1000 ? petCount + 1 : 1;
    petTime = now;
    if (petCount === 5) {
      pet.disabled = true;
      petCount = 0;
    }
    resume();
  });
  const scene = sky.parentElement;
  scene.addEventListener('pointermove', event => {
    if (!compact && !reduced.matches && event.pointerType === 'mouse') pointer = (event.clientX / scene.clientWidth - .5) * -10;
  });
  scene.addEventListener('pointerleave', () => { pointer = 0; });
  new ResizeObserver(setup).observe(sky);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); }).observe(sky);
  document.addEventListener('visibilitychange', resume);
  reduced.addEventListener('change', () => { pointer = shift = 0; setup(); });
})();
