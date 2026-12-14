// File previews and private windows can run without persistent storage.
const cityData = {
  read(key) {
    try {
      return localStorage.getItem(`x-nori:${key}`);
    } catch (error) {
      if (error.name === 'SecurityError') return null;
      throw error;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(`x-nori:${key}`, value);
      return true;
    } catch (error) {
      if (error.name === 'SecurityError' || error.name === 'QuotaExceededError') return false;
      throw error;
    }
  },
};

function pixelSurface(canvas) {
  const c = canvas.getContext('2d');
  const round = Math.round;
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function line(x, y, ex, ey, color, size = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(ex - x), Math.abs(ey - y))));
    for (let i = 0; i <= steps; i++) box(x + (ex - x) * i / steps, y + (ey - y) * i / steps, size, size, color);
  }
  function oval(x, y, rx, ry, color) {
    for (let i = -ry; i <= ry; i++) {
      const dx = round(rx * Math.sqrt(1 - (i / (ry + .2)) ** 2));
      box(x - dx, y + i, dx * 2 + 1, 1, color);
    }
  }
  function gradient(y, height, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    box(x - r, y - r, r * 2, r * 2, g);
  }
  function sprite(x, y, rows, palette) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = palette[row[i]];
        if (color) box(x + i, y + j, 1, 1, color);
      }
    });
  }
  return { c, box, line, oval, gradient, glow, sprite };
}
