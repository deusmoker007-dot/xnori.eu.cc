const arcadeProfile = (() => {
  const $ = s => document.querySelector(s);
  const { text, bind } = locale;
  const awards = [
    ['plays', 1, 'Первая прогулка', 'First steps', 'Сыграть впервые', 'Play once'],
    ['stars', 100, 'Звездочёт', 'Stargazer', 'Собрать 100 звёзд', 'Collect 100 stars'],
    ['plays', 9, 'Девять жизней', 'Nine lives', 'Сыграть 9 раз', 'Play 9 times'],
    ['double', 50, 'Паркурщик', 'Freerunner', '50 двойных прыжков', '50 double jumps'],
    ['clean', 1000, 'Без царапин', 'Unscathed', '1000 очков без потери жизни', 'Score 1,000 without losing a life'],
    ['night', 1, 'Ночной житель', 'Night owl', 'Сыграть с полуночи до 6 утра', 'Play between midnight and 6 am'],
    ['score', 10000, 'Марафонец', 'Marathoner', '10 000 очков за игру', 'Score 10,000 in one game']
  ];
  const skins = [
    ['ginger', 'Рыжий', 'Ginger', '#ee8845'],
    ['black', 'Чёрный', 'Black', '#050509'],
    ['white', 'Белый', 'White', '#fff3ea']
  ];
  const stats = {};
  for (const [key] of awards) {
    const n = Number(cityData.read('game-' + key));
    stats[key] = Number.isSafeInteger(n) && n > 0 ? n : 0;
  }
  const earned = i => stats[awards[i][0]] >= awards[i][1];
  const saved = cityData.read('outfit');
  let skin = skins.find(([id]) => id === saved) || skins[1];
  const sound = $('#game-sound');
  let audio, enabled = cityData.read('game-audio') === 'on';
  sound.setAttribute('aria-pressed', enabled);
  function wake() {
    if (!enabled || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  }
  const tunes = { jump: [392, 587], star: [880, 1175], hit: [220, 147, 98], award: [523, 659, 784, 1047], best: [659, 784, 988, 1319, 1568], bite: [740, 740] };
  function play(name) {
    if (!enabled || !audio) return;
    tunes[name].forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + i * .065;
      osc.type = 'square';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(.022, t);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .095);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + .1);
    });
  }
  sound.onclick = () => {
    enabled = !enabled;
    sound.setAttribute('aria-pressed', enabled);
    cityData.write('game-audio', enabled ? 'on' : 'off');
    if (!enabled) return audio?.suspend();
    wake();
    play('star');
  };
  const prizeList = $('#prizes'), wardrobe = $('#skins');
  function render() {
    $('#prize-count').textContent = `${awards.filter((_, i) => earned(i)).length}/${awards.length}`;
    prizeList.replaceChildren(...awards.map(([key, goal, ru, en, desc, info], i) => {
      const row = document.createElement('div'), hint = document.createElement('small');
      row.classList.toggle('won', earned(i));
      row.textContent = text(ru, en);
        hint.textContent = text(desc, info) + (!earned(i) && goal > 1 ? ` · ${stats[key]}/${goal}` : '');
      row.append(hint);
      return row;
    }));
    wardrobe.replaceChildren(...skins.map(item => {
      const [id, ru, en, color] = item;
      const button = document.createElement('button'), preview = document.createElement('canvas');
      preview.width = 24; preview.height = 28;
      const { box, oval } = pixelSurface(preview);
      oval(12, 14, 9, 7, color);
      for (const x of [4, 17]) box(x, 5, 4, 7, color);
      for (const x of [8, 15]) box(x, 13, 2, 3, id === 'white' ? '#373054' : '#ffda81');
      box(12, 16, 2, 1, '#ff8798');
      button.append(preview, text(ru, en));
      button.setAttribute('aria-pressed', item === skin);
      button.onclick = () => {
        skin = item;
        cityData.write('outfit', id);
        for (const b of wardrobe.children) b.setAttribute('aria-pressed', b === button);
        window.dispatchEvent(new Event('nori-outfit'));
      };
      return button;
    }));
  }
  for (const button of document.querySelectorAll('.game-options [aria-controls]')) {
    button.onclick = () => {
      const show = button.getAttribute('aria-expanded') !== 'true';
      for (const b of document.querySelectorAll('.game-options [aria-controls]')) {
        b.setAttribute('aria-expanded', show && b === button);
        document.getElementById(b.getAttribute('aria-controls')).hidden = !show || b !== button;
      }
      if (show) render();
    };
  }
  bind(render);
  const queue = [], toast = $('#earned');
  function announce() {
    toast.hidden = !queue.length;
    if (toast.hidden) return;
    const award = queue.shift();
    toast.textContent = '★ ' + text(award[2], award[3]);
    play('award');
    setTimeout(announce, 1900);
  }
  function progress(key, value = stats[key] + 1) {
    const old = stats[key];
    if (value <= old) return;
    stats[key] = value;
    cityData.write('game-' + key, value);
    for (const award of awards) {
      if (award[0] !== key || old >= award[1] || value < award[1]) continue;
      queue.push(award);
      if (toast.hidden) announce();
      render();
    }
  }
  return { wake, play, progress, render, get fur() { return skin[3]; } };
})();
