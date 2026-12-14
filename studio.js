(() => {
  const $ = selector => document.querySelector(selector);
  const { text, bind } = locale;
  const drawing = $('#drawing');
  const billboard = $('#billboard canvas');
  const status = $('#draw-status');
  const picker = $('.custom-color input');
  const eraser = $('#erase');
  const palette = {
    w: ['#fff3dd', 'Молочный', 'Cream'], y: ['#ffda70', 'Жёлтый', 'Yellow'], o: ['#ff935c', 'Оранжевый', 'Orange'],
    r: ['#ff557d', 'Коралловый', 'Coral'], p: ['#ff95cb', 'Розовый', 'Pink'], v: ['#bd95ff', 'Сиреневый', 'Lilac'],
    m: ['#8552dc', 'Фиолетовый', 'Purple'], b: ['#627bf2', 'Синий', 'Blue'], c: ['#76dfff', 'Голубой', 'Sky blue'],
    g: ['#61efbb', 'Мятный', 'Mint'], k: ['#241933', 'Чернильный', 'Ink'],
  };
  const templateNames = { 'Нори': 'Nori', 'Сердце': 'Heart', 'Звезда': 'Star', 'Призрак': 'Ghost', 'Гриб': 'Mushroom' };
  const templates = {
    'Нори': [
      '.v..........v.', '.vv........vv.', '.vpv......vpv.', '.vppvvvvvvppv.', '.vkkkkkkkkkkv.',
      'vkkkkkkkkkkkkv', 'vkkkykkkkykkkv', 'vkkyykkkkyykkv',
      'vkkkykppkykkkv', 'vprkkkkkkkkrpv', '.mkkkwwwwkkkm.', '..mmkkkkkkmm..', '....mmmmmm....',
    ],
    'Сердце': [
      '..rrrr....rrrr..', '.rppppr..rppppr.', 'rpwwwpprrppppppr', 'rpwwpppppppppppr',
      'rpwppppppppppprr', 'rpppppppppppprrr', '.rpppppppppprrr.', '..rpppppppprrr..',
      '...rpppppprrr...', '....rpppprrr....', '.....rppprr.....', '......rprr......', '.......rr.......',
    ],
    'Звезда': [
      '.......oo.......', '......oyyo......', '......owyo......', '.....owyyyo.....', '.....oyyyyo.....',
      '.ooooyyyyyyoooo.', 'owwwwyyyyyyyyyyo', '.oyyyyyyyyyyyyo.', '..oyykyyyykyyo..', '...oykyyyykyo...',
      '...oyyppppyyo...', '...oyyyyyyyyo...', '..oyyyyooyyyyo..', '..oyyyo..oyyyo..', '..oyoo....ooyo..', '..oo........oo..',
    ],
    'Призрак': [
      '....cccccc....', '..ccwwwwwwcc..', '.cwwwwwwwwwwc.', '.cwwwwwwwwwwc.', 'cwwwkkwwwkkwwc',
      'cwwwkbwwwkbwwc', 'cwwwkkwwwkkwwc', 'cwppwwwwwwwppc', 'cwwwwwwwwwwwwc', 'cwwwwwwwwwwwwc',
      'cwwwwwwwwwwwwc', 'cwwccwwccwwcwc', 'cwc..cc..cc.cc', 'cc............',
    ],
    'Гриб': [
      '.....rrrrrr.....', '...rrpppppprr...', '..rwwppppppwwr..', '.rwwwppppppwwwr.', '.rwwpppwwpppwwr.',
      'rpppppwwwwpppppr', 'rpppppwwwwpppppr', 'rppppppwwppppppr', 'rrpppppppppppprr', '.rrrrrrrrrrrrrr.',
      '...owwwwwwwwo...', '...owwkwwkwwo...', '...owwkwwkwwo...', '....oyyyyyyo....', '.....oooooo.....',
    ],
  };
  const blank = () => Array(256).fill('');
  const undo = [], redo = [];
  let pixels, brush, selected, stroke;
  let cursor = { x: 7, y: 7 };

  function paint(canvas, picture) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 16, 16);
    picture.forEach((color, i) => {
      if (!color) return;
      c.fillStyle = color;
      c.fillRect(i % 16, Math.floor(i / 16), 1, 1);
    });
  }
  function fromRows(rows) {
    const picture = blank();
    const x = Math.floor((16 - rows[0].length) / 2), y = Math.floor((16 - rows.length) / 2);
    rows.forEach((row, j) => Array.from(row).forEach((key, i) => {
      if (key !== '.') picture[(y + j) * 16 + x + i] = palette[key][0];
    }));
    return picture;
  }
  function load(key) {
    const raw = cityData.read(key);
    if (!raw || raw.length > 2047) return null;
    const data = raw.split(',');
    return data.length === 256 && data.every(s => !s || /^#[0-9a-f]{6}$/i.test(s)) ? data : null;
  }
  let message = [''];
  function updateStatus() {
    status.textContent = text(...message);
  }
  bind(updateStatus);
  function refresh(save = true) {
    paint(drawing, pixels);
    $('#undo').disabled = !undo.length;
    $('#redo').disabled = !redo.length;
    $('#clear').disabled = $('#hang').disabled = $('#download').disabled = !pixels.some(Boolean);
    if (save) {
      message = cityData.write('draft', pixels.join(',')) ? [''] : [
        'Браузер не сохранил черновик. Скачай PNG перед выходом.',
        'Your browser couldn’t save the draft. Download the PNG before leaving.'
      ];
      updateStatus();
    }
  }
  function change(next) {
    if (pixels.every((color, i) => color === next[i])) return;
    undo.push(pixels);
    if (undo.length > 60) undo.shift();
    redo.length = 0;
    pixels = next;
    refresh();
  }
  function restore(from, to) {
    if (!from.length || stroke) return;
    to.push(pixels);
    pixels = from.pop();
    refresh();
  }
  function choose(button, color) {
    selected?.setAttribute('aria-pressed', false);
    selected = button;
    brush = color;
    button.setAttribute('aria-pressed', true);
    eraser.setAttribute('aria-pressed', false);
  }
  function makeButton(name, english) {
    const button = document.createElement('button');
    bind(() => {
      button.title = text(name, english);
      button.setAttribute('aria-label', button.title);
    });
    return button;
  }
  for (const [name, rows] of Object.entries(templates)) {
    const template = fromRows(rows);
    const button = makeButton(name, templateNames[name]);
    const preview = document.createElement('canvas');
    preview.width = preview.height = 16;
    paint(preview, template);
    button.append(preview);
    button.onclick = () => change(template);
    $('.templates').append(button);
  }
  for (const [color, name, english] of Object.values(palette)) {
    const button = makeButton(name, english);
    button.style.backgroundColor = color;
    button.setAttribute('aria-pressed', false);
    button.onclick = () => choose(button, color);
    $('.palette').insertBefore(button, picker.parentElement);
    if (color === palette.p[0]) choose(button, color);
  }
  picker.oninput = () => choose(picker.parentElement, picker.value);
  picker.onclick = picker.oninput;
  eraser.onclick = () => eraser.setAttribute('aria-pressed', eraser.getAttribute('aria-pressed') !== 'true');
  $('#undo').onclick = () => restore(undo, redo);
  $('#redo').onclick = () => restore(redo, undo);
  $('#clear').onclick = () => change(blank());
  const currentColor = () => eraser.getAttribute('aria-pressed') === 'true' ? '' : brush;
  const clamp = n => Math.max(0, Math.min(15, Math.floor(n)));
  function moveTo(x, y) {
    cursor = { x: clamp(x), y: clamp(y) };
    drawing.parentElement.style.setProperty('--x', cursor.x);
    drawing.parentElement.style.setProperty('--y', cursor.y);
  }
  function drawTo(event) {
    const bounds = drawing.getBoundingClientRect();
    const start = stroke.last;
    moveTo((event.clientX - bounds.x) * 16 / bounds.width, (event.clientY - bounds.y) * 16 / bounds.height);
    const dx = start ? cursor.x - start.x : 0, dy = start ? cursor.y - start.y : 0;
    const count = Math.max(1, Math.abs(dx), Math.abs(dy));
    // Interpolate fast pointer moves, keeping an entire drag as one undo step.
    for (let i = 0; i < count; i++) {
      const x = Math.round(cursor.x - i * dx / count), y = Math.round(cursor.y - i * dy / count);
      stroke.picture[y * 16 + x] = stroke.color;
    }
    stroke.last = cursor;
    paint(drawing, stroke.picture);
  }
  drawing.oncontextmenu = e => e.preventDefault();
  drawing.onpointerdown = e => {
    if (stroke || ![0, 2].includes(e.button)) return;
    drawing.focus({ preventScroll: true });
    drawing.setPointerCapture(e.pointerId);
    stroke = { id: e.pointerId, picture: pixels.slice(), color: e.button === 2 ? '' : currentColor() };
    drawTo(e);
  };
  drawing.onpointermove = e => { if (stroke?.id === e.pointerId) drawTo(e); };
  drawing.onlostpointercapture = e => {
    if (stroke?.id !== e.pointerId) return;
    change(stroke.picture);
    stroke = null;
  };
  drawing.onkeydown = e => {
    if (stroke) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[e.key];
    if (direction) moveTo(cursor.x + direction[0], cursor.y + direction[1]);
    else if ([' ', 'Enter', 'Delete', 'Backspace'].includes(e.key)) {
      const picture = pixels.slice();
      picture[cursor.y * 16 + cursor.x] = ['Delete', 'Backspace'].includes(e.key) ? '' : currentColor();
      change(picture);
    } else if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
      if (e.shiftKey) restore(redo, undo);
      else restore(undo, redo);
    } else return;
    e.preventDefault();
  };
  $('#hang').onclick = () => {
    paint(billboard, pixels);
    const saved = cityData.write('sign', pixels.join(','));
    message = saved ? ['Вывеска горит на главной!', 'Your sign is glowing on the home page!']
      : ['Вывеска горит до закрытия страницы.', 'Your sign will stay lit until you close the page.'];
    updateStatus();
    location.hash = 'home';
    $('#billboard').focus({ preventScroll: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      billboard.parentElement.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.55)' }, { transform: 'scale(1)' }],
        { duration: 850, easing: 'ease-in-out', iterations: 2, delay: 650 });
    }
  };
  $('#download').onclick = () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportCanvas.height = 512;
    const c = exportCanvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(drawing, 0, 0, 512, 512);
    const link = document.createElement('a');
    link.href = exportCanvas.toDataURL('image/png');
    link.download = 'xnori.png';
    link.click();
  };
  const sign = load('sign') || fromRows(templates['Нори']);
  pixels = load('draft') || sign;
  paint(billboard, sign);
  refresh(false);
})();
