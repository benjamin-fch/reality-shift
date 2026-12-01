// Phone UI around the engine: camera, world picker, reality slider, peek, glitch, capture.
import { createRealityEngine } from './engine/reality-engine.js';
import { createDemoSource } from './engine/demo-source.js';
import { createDepthEstimator } from './engine/depth-estimator.js';
import { WORLDS } from './engine/worlds/index.js';

const $ = (id) => document.getElementById(id);
const els = {
  video: $('camera'), canvas: $('view'), boot: $('boot'), bootStatus: $('boot-status'),
  bootCamera: $('boot-camera'), bootDemo: $('boot-demo'), worlds: $('worlds'),
  code: $('world-code'), name: $('world-name'), tagline: $('world-tagline'),
  realPct: $('real-pct'), fps: $('fps'), reality: $('reality'), peek: $('peek'),
  auto: $('auto'), flip: $('flip'), shot: $('shot'), toast: $('toast'),
  depthStat: $('depth-stat'), depth: $('depth'),
};

const store = {
  get(k, d) { try { const v = localStorage.getItem('rs:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rs:' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};

const params = new URLSearchParams(location.search);
const ui = {
  worldIndex: Math.max(0, WORLDS.findIndex((w) => w.id === store.get('world', WORLDS[0].id))),
  sliderReality: store.get('reality', 15) / 100,
  shownReality: 0,
  peeking: false,
  facing: 'environment',
  stream: null,
  autoTimer: 0,
  source: null,
  depthSeen: false,
};

let fpsTick = 0;
let engine;
try {
  engine = createRealityEngine({ canvas: els.canvas, worlds: WORLDS, onFrame });
} catch (err) {
  els.bootStatus.textContent = `Impossible de démarrer le rendu : ${err.message}`;
  els.bootCamera.hidden = true;
  els.bootDemo.hidden = true;
  throw err;
}

// ---------- Depth (only for worlds that need it) ----------
const depth = createDepthEstimator({
  onDepth(data, w, h) {
    if (params.has('debug')) { let mn = 255, mx = 0; for (const v of data) { if (v < mn) mn = v; if (v > mx) mx = v; } console.log('depth', w, h, data.length, mn, mx, data.constructor.name); }
    engine.setDepth(data, w, h);
    if (!ui.depthSeen) { ui.depthSeen = true; engine.rescan(); }
  },
  onStatus(s) {
    if (s.phase === 'loading') els.depth.textContent = `${Math.round(s.progress * 100)}%`;
    else if (s.phase === 'ready') { els.depth.textContent = 'OK'; toast(`Scan prêt (${s.device === 'webgpu' ? 'GPU' : 'CPU'})`); }
    else if (s.phase === 'running') els.depth.textContent = `${Math.round(s.ms)}ms`;
    else if (s.phase === 'error') { els.depth.textContent = 'off'; toast('Scan indisponible : profondeur estimée'); }
  },
});

function setSource(src) {
  ui.source = src;
  engine.setSource(src);
  depth.setSource(src);
  syncDepth();
}

function syncDepth() {
  const needs = Boolean(WORLDS[ui.worldIndex].needsDepth);
  els.depthStat.hidden = !needs;
  if (needs && ui.source) depth.start(ui.source);
  else depth.stop();
}

// ---------- Worlds ----------
function renderChips() {
  els.worlds.innerHTML = '';
  WORLDS.forEach((w, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.style.setProperty('--chip-accent', w.accent);
    b.innerHTML = `<small></small><span></span>`;
    b.querySelector('small').textContent = w.code;
    b.querySelector('span').textContent = w.name;
    b.addEventListener('click', () => selectWorld(i));
    els.worlds.append(b);
  });
}

function selectWorld(i, { glitch = true } = {}) {
  ui.worldIndex = (i + WORLDS.length) % WORLDS.length;
  const w = WORLDS[ui.worldIndex];
  engine.setWorld(w.id);
  if (glitch) engine.reveal();
  document.documentElement.style.setProperty('--accent', w.accent);
  els.code.textContent = w.code;
  els.name.textContent = w.name;
  els.tagline.textContent = w.tagline;
  [...els.worlds.children].forEach((c, k) => {
    c.setAttribute('aria-current', String(k === ui.worldIndex));
    if (k === ui.worldIndex) c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  store.set('world', w.id);
  syncDepth();
}

// ---------- Reality mix ----------
function onFrame({ fps }) {
  const target = ui.peeking ? 1 : ui.sliderReality;
  ui.shownReality += (target - ui.shownReality) * 0.18;
  engine.setReality(ui.shownReality);
  if (++fpsTick % 15 === 0) {
    els.fps.textContent = Math.round(fps);
    els.realPct.textContent = `${Math.round(ui.shownReality * 100)}%`;
  }
}

els.reality.value = Math.round(ui.sliderReality * 100);
els.reality.addEventListener('input', () => {
  ui.sliderReality = els.reality.value / 100;
  store.set('reality', Number(els.reality.value));
});

function setPeek(on) {
  ui.peeking = on;
  els.peek.classList.toggle('active', on);
}
els.peek.addEventListener('pointerdown', (e) => { e.preventDefault(); setPeek(true); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) els.peek.addEventListener(ev, () => setPeek(false));
els.peek.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Auto glitch ----------
function scheduleGlitch() {
  ui.autoTimer = setTimeout(() => { engine.reveal(); scheduleGlitch(); }, 5000 + Math.random() * 6000);
}
els.auto.addEventListener('click', () => {
  const on = els.auto.getAttribute('aria-pressed') !== 'true';
  els.auto.setAttribute('aria-pressed', String(on));
  clearTimeout(ui.autoTimer);
  if (on) { engine.reveal(); scheduleGlitch(); }
  toast(on ? 'Glitch auto activé' : 'Glitch auto coupé');
});

// ---------- Gestures on the view ----------
let down = null;
let lastTap = 0;
els.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
els.canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const dx = e.clientX - down.x;
  const dy = e.clientY - down.y;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
    selectWorld(ui.worldIndex + (dx < 0 ? 1 : -1));
  } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
    const now = performance.now();
    if (now - lastTap < 300) document.body.classList.toggle('hud-off');
    lastTap = now;
  }
  down = null;
});

// ---------- Camera ----------
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(window.isSecureContext
      ? 'Ce navigateur ne donne pas accès à la caméra.'
      : 'La caméra exige une page en HTTPS.');
  }
  stopCamera();
  ui.stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: ui.facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  els.video.srcObject = ui.stream;
  await els.video.play();
  setSource(els.video);
}

function stopCamera() {
  ui.stream?.getTracks().forEach((t) => t.stop());
  ui.stream = null;
}

async function boot(useDemo = false) {
  if (useDemo) {
    stopCamera();
    const scene = params.get('demo') === 'street' ? 'street' : 'room';
    setSource(createDemoSource(960, 720, scene));
    hideBoot();
    toast('Mode démo : scène de synthèse');
    return;
  }
  els.bootStatus.textContent = 'Connexion à la caméra…';
  try {
    await startCamera();
    hideBoot();
  } catch (err) {
    const denied = err.name === 'NotAllowedError';
    els.bootStatus.textContent = denied
      ? 'Accès caméra refusé. Autorise-le dans les réglages du navigateur, puis réessaie.'
      : `Caméra indisponible : ${err.message}`;
    els.boot.hidden = false;
  }
}

function hideBoot() {
  els.boot.hidden = true;
  requestWakeLock();
}

els.bootCamera.addEventListener('click', () => boot(false));
els.bootDemo.addEventListener('click', () => boot(true));
els.flip.addEventListener('click', async () => {
  ui.facing = ui.facing === 'environment' ? 'user' : 'environment';
  try { await startCamera(); engine.reveal(); } catch (err) { toast(`Changement impossible : ${err.message}`); }
});

// ---------- Capture ----------
els.shot.addEventListener('click', async () => {
  const blob = await engine.capture();
  if (!blob) return toast('Capture impossible');
  const file = new File([blob], `realityshift-${WORLDS[ui.worldIndex].id}-${Date.now()}.jpg`, { type: 'image/jpeg' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'RealityShift' });
      return;
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Image enregistrée');
});

// ---------- Misc ----------
let toastTimer = 0;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 1800);
}

let wakeLock = null;
async function requestWakeLock() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* optional */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && els.boot.hidden) requestWakeLock();
});

// ---------- Start ----------
renderChips();
selectWorld(ui.worldIndex, { glitch: false });
engine.start();
boot(params.has('demo'));
