function pixelCover(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = 264;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  let seed = 136;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const n = max => Math.floor(random() * max);
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function gradient(y, end, colors) {
    const g = ctx.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  function line(x, y, x2, y2, color, weight = 1) {
    const steps = Math.max(1, Math.abs(x - x2), Math.abs(y - y2));
    for (let i = 0; i <= steps; i++) rect(x + (x2 - x) * i / steps, y + (y2 - y) * i / steps, weight, weight, color);
  }
  function hills(y, height, color) {
    let dy = 0;
    for (let x = 0; x < 264; x++) {
      dy = dy * .95 + n(3) - 1;
      const top = y - height * (.6 + Math.sin(x / 20) * .43) * Math.abs(x - 132) / 132 + dy;
      rect(x, top, 1, 160 - top, color);
    }
  }
  function palm(x, y, length) {
    const ink = '#0a0926';
    for (let i = 0; i < length; i++) rect(x + i ** 2 * .001, y + i, 2 + i / 16, 1, ink);
    for (let j = 0; j < 9; j++) {
      const dx = (j % 2 ? 1 : -1) * (10 + n(20)), dy = n(30) - 15;
      for (let i = 0; i < 24; i++) {
        const t = i / 23, a = x + t * dx, b = y + t * dy - Math.sin(t * Math.PI) * 10;
        rect(a, b, 2, 1 + Math.sin(t * Math.PI) * 2, ink);
        if (i % 2) line(a, b, a + dx * .17, b + n(7), ink);
      }
    }
  }
  function racer() {
    rect(0, 0, 264, 160, gradient(0, 98, ['#180e56', '#4e1a99', '#c52a96', '#ff537d', '#ffae62']));
    for (let i = 0; i < 115; i++) rect(n(264), n(65), 1, 1, '#ffccf799');
    glow(132, 67, 98, '#ff522fbf');
    const sun = gradient(18, 94, ['#fffd95', '#ffb443', '#ff543c', '#ff0869']);
    for (let y = -39; y <= 39; y++) {
      if (y > -8 && y % 6 === 0 || y > 8 && y % 6 === 1 || y > 22 && y % 6 === 2) continue;
      const dx = Math.sqrt(39 * 39 - y * y);
      rect(132 - dx, 58 + y, dx * 2, 1, sun);
    }
    for (let i = 0; i < 32; i++) rect(n(245), 42 + n(32), 2 + n(28), 1, '#ff72a17a');
    hills(97, 54, '#942382');
    hills(92, 26, '#531974');
    for (let x = 0; x < 264; x += 4 + n(4)) {
      const y = 93 - n(9) - n(27) * Math.abs(x - 132) / 132;
      const bw = 4 + n(6);
      rect(x, y, bw, 98 - y, '#241050');
      rect(x + 2, y - 3, 2, 4, '#241050');
      if (n(3) === 0) rect(x + 1, y - 1, 1, 10, '#f955a0');
      for (let yy = y + 3; yy < 95; yy += 4) rect(x + n(bw - 1), yy, 2, 1, '#f24998');
    }
    for (let side = 0; side < 2; side++) {
      ctx.save();
      if (side) { ctx.translate(264, 0); ctx.scale(-1, 1); }
      palm(76, 66, 37);
      palm(46, 47, 54);
      palm(12, 17 + side * 9, 85);
      ctx.restore();
    }
    rect(0, 96, 264, 64, gradient(96, 160, ['#8d298b', '#391367', '#201048', '#130b2d']));
    for (let i = 0; i < 190; i++) rect(n(264), 97 + n(64), 2 + n(15), 1, '#d155f329');
    for (let k = 0; k < 10; k++) {
      const y = 97 + k * k * .8;
      rect(0, y, 264, 1, '#cb41fd63');
    }
    for (const x of [-305, -179, -125, 12, 252, 389, 443, 569]) line(132, 94, x, 159, '#de46ff', 2);
    rect(0, 95, 264, 4, '#25103e');
    rect(0, 97, 264, 1, '#eb6eb2');
    glow(132, 107, 62, '#ff377a99');
    for (let i = 0; i < 22; i++) rect(103 + n(43), 131 + n(23), 5 + n(14), 1, '#ff32664d');
    for (let side = 0; side < 2; side++) {
      ctx.save();
      if (side) { ctx.translate(264, 0); ctx.scale(-1, 1); }
      const body = '#0a0924';
      rect(91, 132, 42, 4, '#170832');
      rect(96, 121, 12, 14, body);
      rect(95, 111, 38, 19, body);
      rect(97, 108, 35, 6, '#441142');
      rect(93, 113, 40, 11, body);
      for (let j = 0; j < 14; j++) {
        const left = 110 - j * .84;
        rect(left, 95 + j, 133 - left, 1, body);
        rect(left, 95 + j, 2, 1, '#fc4d88');
        if (j > 1 && j < 12) rect(left + 4, 95 + j, 129 - left, 1, j % 3 ? '#291342' : '#b33e8f');
      }
      rect(111, 94, 22, 2, '#ff6e95');
      rect(96, 103, 7, 4, '#e63d81');
      rect(94, 108, 40, 2, '#ff5975');
      rect(94, 110, 39, 2, body);
      rect(94, 126, 39, 1, '#6742e2');
      rect(98, 114, 24, 7, '#fa194f');
      rect(98, 122, 32, 1, '#af164b');
      for (let j = 0; j < 4; j++) rect(99 + j * 6, 115, 4, 4, '#ffdb9d');
      rect(126, 120, 6, 4, '#fe86bb');
      rect(99, 129, 6, 2, '#bbaeec');
      glow(110, 117, 21, '#ff205488');
      ctx.restore();
    }
  }
  function grove() {
    rect(0, 0, 264, 160, gradient(0, 144, ['#06486a', '#327f8b', '#b2efb0', '#ffda84']));
    glow(136, 75, 95, '#fffdaaee');
    for (let i = 0; i < 4; i++) {
      const color = ['#398587', '#1c696b', '#12485a', '#0d2741'][i];
      hills(127 + i * 10, 44, color);
      for (let j = 0; j < 26; j++) {
        const x = n(264), y = 146 - n(38) - Math.abs(x - 132) * .79 + i * 8;
        rect(x, y, 2 + i, 140 - y, color);
        for (let k = 0; k < 70; k++) {
          const dx = n(k / 3 + 1);
          rect(x + 1 - dx, y - 49 + k, dx * 2 + 1, 1, color);
        }
      }
    }
    for (let i = 0; i < 166; i++) {
      const x = n(264), y = n(160);
      if (Math.abs(x - 132) > 65 || y < 20) rect(x, y - 11, n(35) + 2, n(18) + 2, '#092b42');
    }
    for (let i = 0; i < 180; i++) {
      const x = n(264), y = n(160);
      rect(x, y, 1, 1, '#fffba4');
      if (n(4) === 0) glow(x, y, 6, '#b7ff6988');
    }
    rect(92, 122, 77, 38, '#102838');
    rect(95, 119, 69, 4, '#86c465');
    for (let i = 0; i < 26; i++) rect(95 + n(68), 116 + n(6), 2, 4, '#acd760');
    rect(126, 100, 10, 19, '#212135');
    rect(123, 96, 16, 12, '#fb7546');
    rect(126, 93, 10, 16, '#ff9748');
    rect(128, 99, 11, 6, '#441e41');
    rect(135, 101, 2, 2, '#fff3ab');
    line(129, 107, 114, 102, '#f95144', 3);
    line(114, 102, 109, 105, '#ff8936', 3);
    rect(144, 97, 2, 23, '#583445');
    rect(142, 92, 6, 7, '#ffd16e');
    glow(145, 95, 22, '#ffbf49bd');
  }
  if (theme === '@neon') racer();
  else grove();
  return canvas;
}
