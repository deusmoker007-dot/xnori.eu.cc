function miniGame(mode, run, width, tools) {
  const { box, oval, line, cat, sparkle, glow, scene, gradient, health } = tools;
  const { play, progress } = arcadeProfile;
  const { text } = locale;
  const random = Math.random, round = Math.round;
  const clamp = x => Math.min(width - 14, Math.max(14, x));
  let x = width / 2, target = x, direction = 0, age = 0;
  function steer(dt, speed) {
    if (direction) target = clamp(x + direction * speed * dt);
    x += Math.sign(target - x) * Math.min(Math.abs(target - x), speed * dt);
  }
  function controls(key, down) {
    const sign = key === 'left' ? -1 : key === 'right' ? 1 : 0;
    if (down && sign) direction = sign;
    if (!down && sign === direction) direction = 0;
  }
  function hit() {
    run.lives--;
    run.hurt = true;
    play('hit');
    health();
  }
  function collect(value) {
    run.bonus += value;
    run.stars++;
    progress('stars');
    play('star');
  }
  function move(px) { target = clamp(px); }

  if (mode === 'stars') {
    let next = .3, safe = 0;
    const drops = [];
    return {
      key: controls, pointer: move, drag: move,
      update(dt) {
        age += dt;
        steer(dt, 230);
        safe -= dt;
        if (age >= next) {
          drops.push({ x: 10 + random() * (width - 20), y: -8, rock: random() < .36, speed: 47 + random() * 30 + Math.min(65, age) });
          next += Math.max(.26, .58 - age * .005);
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += dt * d.speed;
          if (d.y > 101 && d.y < 131 && Math.abs(x - d.x) < 17) {
            if (!d.rock) collect(100);
            else if (safe <= 0) { hit(); safe = 1; }
            drops.splice(i, 1);
          } else if (d.y > 137) drops.splice(i, 1);
        }
      },
      draw() {
        scene(age * 5);
        if (!age) {
          for (let i = 0; i < 6; i++) sparkle(width * (.52 + i * .08), 39 + (i * 37) % 62);
        }
        for (const d of drops) {
          if (!d.rock) { sparkle(d.x, d.y); continue; }
          glow(d.x, d.y, 13, '#ff6a37a8');
          oval(d.x, d.y, 6, 6, '#ff8645');
          oval(d.x, d.y, 4, 4, '#ffdb79');
          box(d.x - 1, d.y - 1, 2, 2, '#fff4c1');
        }
        cat(age ? x : width * .72, 131, age * (target === x ? 2 : 16), false, 1, safe > .6);
      }
    };
  }

  if (mode === 'clouds') {
    let y = 130, velocity = -208, height = 0, lastX = x;
    const pads = [{ x, y }];
    function addPads() {
      while (pads.at(-1).y > -30) {
        const spacing = 48 + random() * 40 + Math.min(16, height / 300);
        lastX = clamp(lastX + (random() < .5 ? -1 : 1) * spacing);
        pads.push({ x: lastX, y: pads.at(-1).y - 31 - random() * 10, star: random() < .42 });
      }
    }
    addPads();
    return {
      key: controls, pointer: move, drag: move,
      update(dt) {
        age += dt;
        steer(dt, 188);
        const before = y;
        velocity += 500 * dt;
        y += velocity * dt;
        for (const pad of pads) {
          if (Math.abs(pad.x - x) > 24) continue;
          if (pad.star && Math.abs(y - pad.y) < 10) { collect(60); pad.star = false; }
          if (velocity > 0 && before <= pad.y && y >= pad.y) {
            velocity = -208;
            y = pad.y;
            play('jump');
          }
        }
        if (y < 63) {
          height += 63 - y;
          for (const pad of pads) pad.y += 63 - y;
          y = 63;
          while (pads[0].y > 155) pads.shift();
          addPads();
          run.distance = height * 10;
        }
        if (y > 167) {
          hit();
          const base = pads.find(p => p.y < 135);
          x = target = base.x;
          y = base.y;
          velocity = -208;
        }
      },
      draw() {
        box(0, 0, width, 156, gradient(0, 156, '#171642', '#7251c3', '#ffafab'));
        for (let i = 0; i < 70; i++) box((i * 79) % width, (17 * i + height * .16) % 156, 1, 1, '#fff5ca9c');
        oval(width * .76, 43, 18, 18, '#ffdeb2');
        for (const pad of pads) {
          oval(pad.x, pad.y + 5, 18, 4, '#a499f0');
          for (const off of [-11, 0, 11]) oval(pad.x + off, pad.y + 3, 8, off ? 3 : 5, '#ffeaef');
          if (pad.star) sparkle(pad.x, pad.y - 13);
        }
        cat(x, y, age * 6, true);
      }
    };
  }

  return mode === 'stars' ? null : {
    key(key, down) { controls(key, down); },
    pointer: move,
    drag: move,
    update() {},
    draw() { box(0, 0, width, 156, '#17132f'); }
  };
}
