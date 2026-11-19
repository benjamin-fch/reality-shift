// Synthetic scene used when no camera is available (desktop test, denied permission).
// Returns a <canvas> that animates itself; pass it to engine.setSource().
export function createDemoSource(width = 960, height = 720) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  function draw(t) {
    const s = t / 1000;
    // Sky and floor.
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.55);
    sky.addColorStop(0, '#8fb7de');
    sky.addColorStop(1, '#dfe8ef');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height * 0.55);
    ctx.fillStyle = '#6b6a63';
    ctx.fillRect(0, height * 0.55, width, height * 0.45);

    // Buildings.
    const blds = [[40, 180, 150, '#a9774f'], [210, 120, 120, '#c9c2b5'], [350, 230, 170, '#7d8a94'],
      [560, 150, 130, '#b9a27c'], [720, 90, 200, '#9aa4a8']];
    for (const [x, top, w, col] of blds) {
      ctx.fillStyle = col;
      ctx.fillRect(x, top, w, height * 0.55 - top);
      ctx.fillStyle = 'rgba(40,50,70,.55)';
      for (let wy = top + 20; wy < height * 0.5; wy += 38) {
        for (let wx = x + 14; wx < x + w - 24; wx += 34) ctx.fillRect(wx, wy, 18, 22);
      }
    }
    // Tree.
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(880, 300, 22, 110);
    ctx.fillStyle = '#3f7d34';
    ctx.beginPath(); ctx.arc(890, 290, 60, 0, Math.PI * 2); ctx.fill();

    // Road markings scrolling.
    ctx.fillStyle = '#e8e2c8';
    for (let i = 0; i < 8; i++) {
      const x = ((i * 160 - s * 120) % (width + 160) + width + 160) % (width + 160) - 160;
      ctx.fillRect(x, height * 0.78, 90, 10);
    }
    // Walking person (warm tones).
    const px = (s * 90) % (width + 100) - 50;
    const bob = Math.sin(s * 6) * 4;
    ctx.fillStyle = '#e0a98a';
    ctx.beginPath(); ctx.arc(px, 400 + bob, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(px - 18, 420 + bob, 36, 70);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(px - 16, 490 + bob, 12, 60);
    ctx.fillRect(px + 4, 490 + bob, 12, 60);
    // Car.
    const cx = width - ((s * 200) % (width + 300));
    ctx.fillStyle = '#2b6cb0';
    ctx.fillRect(cx, 560, 200, 60);
    ctx.fillRect(cx + 40, 520, 110, 45);
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(cx + 45, 625, 20, 0, Math.PI * 2); ctx.arc(cx + 155, 625, 20, 0, Math.PI * 2); ctx.fill();

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  return c;
}
