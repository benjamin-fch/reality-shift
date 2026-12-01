// Synthetic scene used when no camera is available (desktop test, denied permission).
// Returns a <canvas> that animates itself; pass it to engine.setSource().
// scene: 'street' (flat city) or 'room' (interior with perspective, for depth worlds).
export function createDemoSource(width = 960, height = 720, scene = 'street') {
  if (scene === 'room') return createRoomSource(width, height);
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

// Perspective living room with a gently swaying camera.
function createRoomSource(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  const quad = (pts, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  const grad = (x0, y0, x1, y1, a, b) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };

  function draw(t) {
    const s = t / 1000;
    const ox = Math.sin(s * 0.5) * 30;
    const oy = Math.sin(s * 0.37) * 12;
    ctx.save();
    ctx.translate(ox, oy);
    const W = width, H = height;
    // Back wall box.
    const bx0 = 300, bx1 = 660, by0 = 190, by1 = 430;
    const L = -60, R = W + 60, T = -40, B = H + 40;
    quad([[L, T], [R, T], [bx1, by0], [bx0, by0]], grad(0, T, 0, by0, '#d9d4cb', '#c4bdb1'));      // ceiling
    quad([[L, B], [R, B], [bx1, by1], [bx0, by1]], grad(0, B, 0, by1, '#8a5a35', '#5d3d25'));      // floor
    quad([[L, T], [bx0, by0], [bx0, by1], [L, B]], grad(L, 0, bx0, 0, '#b9b2a6', '#a29b8f'));      // left wall
    quad([[R, T], [bx1, by0], [bx1, by1], [R, B]], grad(R, 0, bx1, 0, '#c8c1b5', '#aaa397'));      // right wall
    quad([[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], '#bdb5a8');                            // back wall
    // Floor boards.
    ctx.strokeStyle = 'rgba(40,25,15,.35)';
    ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(480 + i * 20, by1);
      ctx.lineTo(480 + i * 170, B);
      ctx.stroke();
    }
    // Window on the left wall.
    quad([[60, 150], [220, 205], [220, 360], [60, 390]], grad(60, 150, 220, 360, '#cfe6f7', '#8fb9d8'));
    // Sofa against the back wall.
    quad([[340, 340], [620, 340], [620, 430], [340, 430]], '#3f5d7a');
    quad([[330, 380], [630, 380], [640, 440], [320, 440]], '#4c7090');
    // Coffee table (box) in front.
    quad([[330, 500], [630, 500], [700, 560], [260, 560]], grad(0, 500, 0, 560, '#2e2a27', '#45403b'));
    quad([[260, 560], [700, 560], [700, 585], [260, 585]], '#1f1c1a');
    quad([[275, 585], [295, 585], [295, 690], [275, 690]], '#1f1c1a');
    quad([[665, 585], [685, 585], [685, 690], [665, 690]], '#1f1c1a');
    // Plant on the right.
    quad([[760, 520], [840, 520], [830, 620], [770, 620]], '#b5643c');
    ctx.fillStyle = '#3e7a3a';
    ctx.beginPath(); ctx.arc(800, 470, 70, 0, Math.PI * 2); ctx.fill();
    // Floor lamp.
    quad([[700, 230], [770, 230], [790, 290], [680, 290]], '#efe3c2');
    quad([[731, 290], [739, 290], [739, 450], [731, 450]], '#333');
    ctx.restore();
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  return c;
}
