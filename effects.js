(() => {
  const toggle = document.querySelector('.effects');
  const rainButton = document.querySelector('[data-sky=rain]');
  if (!window.AudioContext) {
    toggle.hidden = true;
    return;
  }

  let audio, key, rain, rainBuffer;

  function makeKey() {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .055), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / buffer.sampleRate;
      const tap = (Math.random() - .5) * Math.exp(-t * 640);
      const body = Math.sin(2 * Math.PI * 410 * t) * Math.exp(-t * 140);
      const click = Math.sin(2 * Math.PI * 1680 * t) * Math.exp(-t * 330);
      samples[i] = tap + .38 * body + .23 * click;
    }
    return buffer;
  }

  function makeRain() {
    const rate = 24000;
    const buffer = audio.createBuffer(2, rate * 13, rate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let low = 0, high = 0;
      for (let i = 0; i < samples.length; i++) {
        const noise = Math.random() * 2 - 1;
        low += .038 * (noise - low);
        high += .44 * (noise - high);
        samples[i] = .74 * low + .19 * high;
      }
      // Short, uneven impacts break up the steady wash of distant rain.
      for (let i = 0; i < samples.length; i += 80 + Math.floor(Math.random() * 680)) {
        const tone = (800 + Math.random() * 2800) * 2 * Math.PI / rate;
        const level = .025 + Math.random() ** 4 * .23;
        for (let j = 0; j < 720; j++) {
          samples[(i + j) % samples.length] += level * Math.exp(-j / 115) * (Math.sin(tone * j) + Math.random() - .5);
        }
      }
    }
    return buffer;
  }

  function syncRain() {
    if (!audio) return;
    const wet = rainButton.getAttribute('aria-pressed') === 'true';
    if (wet && !rain) {
      const source = audio.createBufferSource();
      source.buffer = rainBuffer ??= makeRain();
      source.loop = true;
      const gain = audio.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(audio.destination);
      source.start();
      rain = { source, gain };
    }
    if (!rain) return;
    clearTimeout(rain.stopTimer);
    const level = rain.gain.gain;
    const now = audio.currentTime;
    const current = level.value;
    level.cancelScheduledValues(now);
    level.setValueAtTime(current, now);
    level.linearRampToValueAtTime(wet ? .05 : 0, now + 2.5);
    if (!wet) rain.stopTimer = setTimeout(() => {
      rain.source.stop();
      rain = null;
    }, 2600);
  }

  document.querySelector('#hello').addEventListener('nickname-key', event => {
    if (!audio || audio.state !== 'running' || document.hidden) return;
    const source = audio.createBufferSource();
    source.buffer = key;
    source.playbackRate.value = (event.detail ? .75 : 1) * (.93 + Math.random() * .14);
    const gain = audio.createGain();
    gain.gain.value = (event.detail ? .049 : .075) * (.85 + Math.random() * .3);
    source.connect(gain).connect(audio.destination);
    source.start();
  });

  new MutationObserver(syncRain).observe(rainButton, { attributeFilter: ['aria-pressed'] });
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) audio.suspend();
    else audio.resume();
  });
  toggle.addEventListener('click', () => {
    if (audio) {
      clearTimeout(rain?.stopTimer);
      audio.close();
      audio = rain = null;
    } else {
      audio = new AudioContext();
      audio.resume();
      key ??= makeKey();
      syncRain();
    }
    toggle.setAttribute('aria-pressed', !!audio);
  });
})();
