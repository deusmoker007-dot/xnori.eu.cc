(() => {
  const room = document.querySelector('#room');
  const lamp = document.querySelector('#lamp');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { c, box, oval, glow, gradient, line } = pixelSurface(room);
  const dark = '#141026';
  let on = cityData.read('lamp') !== 'off';

  function windowView() {
    box(0, 0, 260, 158, gradient(0, 115, '#2b1f49', '#56305f', '#25183b'));
    box(119, 0, 141, 104, dark);
    box(124, 0, 136, 99, gradient(0, 88, '#271950', '#5442a4', '#b565b7', '#ffa196'));
    for (let i = 0; i < 105; i++) {
      box(124 + (i * 79) % 136, (i * 37 + i * i) % 70, 1, 1, i % 5 ? '#d0b4eeaf' : '#ffead5');
    }
    glow(186, 28, 32, '#ff9ebaad');
    oval(186, 28, 12, 12, '#ffebbd');
    oval(187, 29, 11, 11, gradient(17, 23, '#fff3cd', '#ffb991'));
    box(159, 33, 18, 1, '#f7b0d4');
    box(189, 34, 30, 1, '#f8a5bc');
    box(196, 36, 13, 1, '#f08bbf');
    for (let i = 0; i < 17; i++) {
      const x = 124 + i * 8, y = 48 + (i * 19) % 32;
      box(x, y, 9, 99 - y, '#493470');
      box(x + 2, y - 3, 4, 3, '#493470');
      box(x + 3, y - 9, 1, 9, '#493470');
      for (let j = 0; j < 5; j++) box(x + 1 + j * i % 5, y + j * 4 + 3, 2, 1, j % 2 ? '#f592bc' : '#ab90db');
    }
    for (let i = 0; i < 10; i++) {
      const x = 124 + i * 14, y = 65 + (i * 13) % 24;
      box(x, y, 15, 99 - y, '#211942');
      box(x + 8, y, 6, 99 - y, '#37275e');
      box(x, y, 2, 13, i % 2 ? '#f278c6' : '#8868da');
      for (let j = 0; j < 4; j++) box(x + 5, y + j * 4 + 4, 2, 2, j % 2 ? '#ff9277' : '#ab7ccb');
    }
    box(151, 0, 4, 100, dark);
    box(215, 0, 4, 100, dark);
    box(119, 48, 141, 3, dark);
    box(119, 99, 141, 9, '#241631');
    box(125, 100, 135, 1, '#9a5b8c');
    for (let i = 0; i < 114; i++) {
      const x = 114 + i, y = Math.round(6 + 12 * Math.sin(Math.PI * i / 114));
      box(x, y, 1, 1, dark);
      if (i % 13 === 0) {
        box(x, y + 1, 1, 3, dark);
        glow(x, y + 5, 7, on ? '#ff985bba' : '#d688ff77');
        oval(x, y + 5, 1, 2, on ? '#ffe39c' : '#dcadff');
      }
    }
  }

  function desk() {
    box(0, 108, 260, 50, gradient(108, 48, '#673957', '#9a565e', '#3a233e'));
    for (let i = 0; i < 80; i++) box((i * 51) % 258, 109 + (i * 19) % 41, 5 + (i * 7) % 20, 1, '#ba79633b');
    box(0, 150, 260, 2, '#b47875');
    box(0, 152, 260, 6, '#321d33');
    box(0, 38, 98, 5, dark);
    box(0, 38, 98, 1, '#9c5476');
    for (let i = 0; i < 7; i++) {
      const x = 6 + i * 7, y = 10 + i * 7 % 12;
      box(x, y, 6, 38 - y, ['#81578c', '#ac527c', '#503b6f', '#af725d'][i % 4]);
      box(x, y + 3, 6, 2, '#f1a18083');
      box(x, 33, 6, 1, '#583e64');
    }
    box(64, 27, 20, 11, '#88516d');
    box(61, 24, 26, 5, '#be7074');
    for (let i = 0; i < 11; i++) {
      const x = 53 + (i * 23) % 46, y = 3 + (i * 13) % 18;
      line(74, 24, x, y, '#2d4247');
      oval(x, y, 5, 3, i % 2 ? '#367066' : '#559572');
      line(x - 3, y, x + 1, y - 2, '#9db575');
    }
    for (let i = 0; i < 4; i++) {
      oval(93 - i % 2 * 4, 22 + i * 7, 3, 4, '#406862');
      box(90, 21 + i * 7, 1, 6, '#426e5e');
    }
    oval(129, 119, 45, 6, '#482944');
    box(121, 99, 15, 19, dark);
    box(104, 116, 49, 4, dark);
    box(111, 116, 40, 1, '#634567');
    box(77, 49, 105, 59, dark);
    box(79, 47, 101, 62, dark);
    box(80, 47, 99, 1, '#7b537c');
    box(82, 52, 95, 49, '#221a3c');
    box(82, 52, 95, 6, '#443360');
    ['#ff7292', '#ffcb86', '#74e8bd'].forEach((color, i) => box(85 + i * 4, 54, 2, 2, color));
    box(82, 58, 20, 43, '#30254e');
    for (let i = 0; i < 9; i++) {
      box(86, 62 + i * 4, 2, 2, i % 3 ? '#8466ad' : '#f1a794');
      box(90, 62 + i * 4, i % 4 + 5, 2, '#695698');
      const x = 108 + [0, 4, 8, 8, 4, 8, 12, 4, 0][i], y = 62 + i * 4;
      box(x, y, 5 + i % 5, 2, i % 3 ? '#b295fb' : '#f478bd');
      if (i % 4 !== 3 && i < 8) {
        box(x + 11, y, 10 + (i * 7) % 11, 2, i % 2 ? '#8ae0ca' : '#ffd388');
        box(x + 34, y, 5 + (i * 5) % 9, 2, '#8674df');
      }
    }
    box(83, 100, 93, 1, '#7b58b5');
    box(128, 104, 3, 1, '#84ffde');
    glow(128, 81, 83, '#8e6fff37');
    box(76, 127, 97, 16, dark);
    box(76, 126, 97, 14, '#483154');
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 18; i++) box(79 + i * 5, 127 + j * 3, 4, 2, ['#b67396', '#e59494', '#835f91'][i % 3]);
    }
    box(104, 136, 33, 2, '#f9b296');
    oval(186, 136, 7, 5, dark);
    oval(186, 134, 7, 5, '#895686');
    box(186, 130, 1, 3, '#e6b3ca');
  }

  function light() {
    oval(24, 118, 19, 4, dark);
    line(24, 116, 9, 77, dark, 5);
    line(9, 77, 38, 57, dark, 4);
    line(28, 115, 13, 77, '#a76065', 1);
    oval(11, 78, 5, 5, '#342035');
    oval(11, 78, 2, 2, '#cd846b');
    if (on) {
      for (let y = 0; y < 57; y++) box(37 - y * .36, 73 + y, 33 + y * .94, 1, '#ffb04628');
      glow(54, 84, 87, '#ff7e348c');
      glow(59, 113, 41, '#ffce6a89');
      glow(53, 76, 30, '#ffcc6ad8');
    }
    oval(52, 73, 7, 7, on ? '#fff5bf' : '#836171');
    for (let i = 0; i < 17; i++) box(41 - i * .66, 56 + i, 18 + i * 1.36, 1, i < 4 ? '#622f49' : '#bd5354');
    box(30, 71, 41, 3, on ? '#ffb55e' : '#813957');
    box(31, 74, 39, 1, on ? '#ffea9a' : '#593556');
    oval(58, 127, 14, 3, '#603045');
    oval(68, 117, 5, 6, '#e5998a');
    oval(68, 117, 3, 4, '#834457');
    box(47, 108, 18, 17, '#d8747d');
    box(47, 109, 4, 15, '#ffbe83');
    oval(56, 125, 8, 2, '#c6657b');
    oval(56, 108, 9, 3, '#ffe0a3');
    oval(56, 108, 7, 2, '#793744');
    box(54, 115, 2, 2, '#ffefd1');
    box(57, 115, 2, 2, '#ffefd1');
    box(55, 117, 3, 2, '#ffefd1');
    box(56, 119, 1, 1, '#ffefd1');
  }
  function nap() {
    oval(219, 127, 35, 6, '#422343');
    oval(223, 114, 25, 15, dark);
    oval(228, 114, 19, 13, '#261b36');
    oval(221, 118, 15, 10, dark);
    for (let i = 0; i < 10; i++) {
      box(186, 99 + i, 2 + i, 6, dark);
      box(208 - i, 99 + i, 2 + i, 6, dark);
    }
    box(186, 99, 1, 11, '#fc9976');
    box(208, 100, 1, 8, '#b87092');
    oval(198, 115, 15, 11, dark);
    for (const x of [189, 201]) {
      box(x, 115, 5, 1, '#ffc48c');
      box(x + 1, 116, 3, 1, '#ffc48c');
    }
    box(196, 117, 3, 2, '#d4748b');
    oval(192, 126, 7, 2, '#2b1a38');
    oval(206, 126, 7, 2, '#2b1a38');
    line(210, 119, 216, 122, '#e95476', 2);
    box(214, 124, 3, 3, '#ffca73');
    for (let i = 0; i < 30; i++) {
      box(244 - i, 113 + 15 * Math.sin(i / 13), 5, 5, dark);
    }
  }
  function updateLampTitle() {
    lamp.title = on ? locale.text('Выключить лампу', 'Turn the lamp off') : locale.text('Включить лампу', 'Turn the lamp on');
  }
  locale.bind(updateLampTitle);
  function paint() {
    windowView();
    desk();
    light();
    nap();
    if (!on) {
      box(0, 0, 260, 158, '#0d0d3b7f');
      glow(128, 81, 70, '#7e8eff52');
      glow(190, 36, 65, '#839aff42');
      box(128, 104, 3, 1, '#84ffde');
    }
    lamp.setAttribute('aria-pressed', on);
    updateLampTitle();
    lamp.querySelector('use').setAttribute('href', on ? '#sun' : '#moon');
  }
  const still = document.createElement('canvas');
  still.width = room.width;
  still.height = room.height;
  let timer, visible = false;
  function animate() {
    const t = reduced.matches ? 0 : performance.now() / 1000;
    c.drawImage(still, 0, 0);
    if (Math.cos(t * 5) > 0) box(116, 93, 1, 4, '#f3c7f7');
    for (let i = 0; i < 2; i++) {
      const phase = (t * 6 + i * 10) % 20;
      c.globalAlpha = Math.sin(phase / 20 * Math.PI);
      const x = 193 + phase * .67, y = 98 - phase;
      box(x, y, 5, 1, '#fae0ff');
      line(x + 4, y, x, y + 4, '#fae0ff');
      box(x, y + 4, 5, 1, '#fae0ff');
    }
    c.globalAlpha = 1;
    for (let j = 0; j < 16; j++) {
      box(54 + Math.sin(j / 3 + t * 3) * 2, 103 - j, 2, 1, '#ffeab276');
    }
  }
  function refresh() {
    paint();
    still.getContext('2d').drawImage(room, 0, 0);
    animate();
  }
  function schedule() {
    clearInterval(timer);
    if (visible && !document.hidden && !reduced.matches) timer = setInterval(animate, 120);
    else animate();
  }
  lamp.onclick = () => {
    on = !on;
    cityData.write('lamp', on ? 'on' : 'off');
    refresh();
  };
  refresh();
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(room);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
})();
