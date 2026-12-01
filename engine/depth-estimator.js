// Feeds frames from any image source to the depth worker, one at a time,
// and hands each closeness map (255 = near) to onDepth. UI-free.
//
//   const depth = createDepthEstimator({ onDepth: (d, w, h) => engine.setDepth(d, w, h) });
//   depth.start(videoOrCanvas);
//   depth.stop();

export function createDepthEstimator({ onDepth, onStatus, maxSize = 256 } = {}) {
  let worker = null;
  let source = null;
  let busy = false;
  let running = false;
  let ready = false;
  let smoothed = null;
  const files = new Map();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const status = (s) => onStatus?.(s);

  function ensureWorker() {
    if (worker) return;
    worker = new Worker(new URL('./depth-worker.js', import.meta.url), { type: 'module' });
    status({ phase: 'loading', progress: 0 });
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') {
        files.set(m.file, m);
        let loaded = 0, total = 0;
        for (const f of files.values()) { loaded += f.loaded; total += f.total; }
        status({ phase: 'loading', progress: total ? loaded / total : 0 });
      } else if (m.type === 'ready') {
        ready = true;
        status({ phase: 'ready', device: m.device });
        pump();
      } else if (m.type === 'depth') {
        busy = false;
        const data = smooth(m.data);
        onDepth?.(data, m.width, m.height);
        status({ phase: 'running', ms: m.ms });
        if (running) requestAnimationFrame(pump);
      } else if (m.type === 'frame-error') {
        busy = false;
        if (running) setTimeout(pump, 500);
      } else if (m.type === 'error') {
        status({ phase: 'error', message: m.message });
      }
    };
  }

  // Stretch contrast between the 2nd and 98th percentiles so slopes stand out.
  function stretch(data) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < data.length; i++) hist[data[i]]++;
    const lowCount = data.length * 0.02, highCount = data.length * 0.98;
    let acc = 0, lo = 0, hi = 255;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= lowCount) { lo = v; break; } }
    acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= highCount) { hi = v; break; } }
    const k = 255 / Math.max(1, hi - lo);
    for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, (data[i] - lo) * k));
    return data;
  }

  // Temporal smoothing to calm flicker between frames.
  function smooth(data) {
    stretch(data);
    if (!smoothed || smoothed.length !== data.length) {
      smoothed = new Uint8Array(data);
      return smoothed;
    }
    for (let i = 0; i < data.length; i++) smoothed[i] = (smoothed[i] + data[i] * 3) >> 2;
    return new Uint8Array(smoothed);
  }

  function sourceSize(src) {
    if (src.videoWidth) return [src.videoWidth, src.videoHeight];
    return [src.width, src.height];
  }

  function pump() {
    if (!running || busy || !ready || !source) return;
    const [sw, sh] = sourceSize(source);
    if (!sw || !sh) { requestAnimationFrame(pump); return; }
    const k = Math.min(1, maxSize / Math.max(sw, sh));
    const w = Math.max(16, Math.round(sw * k));
    const h = Math.max(16, Math.round(sh * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.drawImage(source, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    busy = true;
    worker.postMessage({ type: 'frame', data: data.buffer, width: w, height: h }, [data.buffer]);
  }

  return {
    start(src) {
      source = src;
      running = true;
      ensureWorker();
      pump();
    },
    setSource(src) { source = src; smoothed = null; },
    stop() { running = false; },
    get ready() { return ready; },
  };
}
