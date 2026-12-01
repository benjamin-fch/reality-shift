// Module worker: runs Depth Anything V2 (small) on frames sent by depth-estimator.js.
// Everything stays on the device; only the model weights are downloaded (once, then cached).
import { pipeline, RawImage, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';

const MODEL = 'onnx-community/depth-anything-v2-small';
env.allowLocalModels = false;

let estimator = null;
let device = null;

function progress(p) {
  if (p.status === 'progress' && p.total) {
    postMessage({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total });
  }
}

async function load() {
  const attempts = [];
  if (self.navigator?.gpu) attempts.push({ device: 'webgpu', dtype: 'fp16' });
  attempts.push({ device: 'wasm', dtype: 'q8' });

  let lastError;
  for (const opts of attempts) {
    try {
      estimator = await pipeline('depth-estimation', MODEL, { ...opts, progress_callback: progress });
      device = opts.device;
      postMessage({ type: 'ready', device });
      return;
    } catch (err) {
      lastError = err;
    }
  }
  postMessage({ type: 'error', message: String(lastError?.message || lastError) });
}

const loading = load();

self.onmessage = async (e) => {
  const { type, data, width, height } = e.data;
  if (type !== 'frame') return;
  await loading;
  if (!estimator) return;
  const t0 = performance.now();
  try {
    const image = new RawImage(new Uint8ClampedArray(data), width, height, 4);
    const { depth } = await estimator(image);
    const out = new Uint8Array(depth.data); // copy: own buffer we can transfer
    postMessage({ type: 'depth', data: out, width: depth.width, height: depth.height, ms: performance.now() - t0 }, [out.buffer]);
  } catch (err) {
    postMessage({ type: 'frame-error', message: String(err?.message || err) });
  }
};
