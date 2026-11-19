// RealityShift engine — portable, UI-free.
// Takes any image source (camera <video>, <canvas>, <img>) and renders it
// through a "world" shader on a WebGL2 canvas. No DOM besides the canvas.
//
//   const engine = createRealityEngine({ canvas, worlds: WORLDS });
//   engine.setSource(videoElement);
//   engine.setWorld('neon-grid');
//   engine.setReality(0.15);   // 0 = full virtual, 1 = full reality
//   engine.reveal();           // glitch sweep that tears through to reality
//   engine.start();

import { VERTEX_SHADER, PRELUDE, MAIN } from './glsl-common.js';

const REVEAL_DURATION = 0.75; // seconds

export function createRealityEngine({ canvas, worlds, maxPixelRatio = 1.5, onFrame } = {}) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('WebGL2 indisponible sur cet appareil.');

  const programs = new Map();
  for (const w of worlds) programs.set(w.id, buildProgram(gl, w));

  // Fullscreen triangle pair.
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  const state = {
    source: null,
    worldId: worlds[0].id,
    reality: 0,
    revealStart: -1,
    running: false,
    raf: 0,
    t0: performance.now(),
    fps: 0,
    lastFrame: performance.now(),
  };

  function sourceSize(src) {
    if (!src) return [1, 1];
    if (src.videoWidth) return [src.videoWidth, src.videoHeight];
    return [src.width || 1, src.height || 1];
  }

  function sourceReady(src) {
    if (!src) return false;
    if (src instanceof HTMLVideoElement) return src.readyState >= 2 && src.videoWidth > 0;
    return true;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function render(now) {
    state.raf = requestAnimationFrame(render);
    resize();
    const time = (now - state.t0) / 1000;

    const dt = now - state.lastFrame;
    state.lastFrame = now;
    state.fps = state.fps * 0.9 + (1000 / Math.max(dt, 1)) * 0.1;

    const src = state.source;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (sourceReady(src)) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }

    const p = programs.get(state.worldId);
    gl.useProgram(p.program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(p.aPos);
    gl.vertexAttribPointer(p.aPos, 2, gl.FLOAT, false, 0, 0);

    // Cover-fit: crop the camera to fill the canvas without distortion.
    const [sw, sh] = sourceSize(src);
    const camAspect = sw / sh;
    const outAspect = canvas.width / canvas.height;
    let sx = 1, sy = 1;
    if (camAspect > outAspect) sx = outAspect / camAspect;
    else sy = camAspect / outAspect;

    let reveal = -1;
    if (state.revealStart >= 0) {
      const k = (time - state.revealStart) / REVEAL_DURATION;
      if (k >= 1) state.revealStart = -1;
      else reveal = 1.15 - k * 1.3;
    }

    gl.uniform1i(p.u.cam, 0);
    gl.uniform2f(p.u.res, canvas.width, canvas.height);
    gl.uniform1f(p.u.time, time);
    gl.uniform1f(p.u.reality, state.reality);
    gl.uniform1f(p.u.reveal, reveal);
    gl.uniform2f(p.u.uvScale, sx, sy);
    gl.uniform2f(p.u.uvOffset, (1 - sx) / 2, (1 - sy) / 2);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (onFrame) onFrame({ fps: state.fps, time });
  }

  return {
    worlds,
    get world() { return worlds.find((w) => w.id === state.worldId); },
    get reality() { return state.reality; },
    get fps() { return state.fps; },
    setSource(src) { state.source = src; },
    setWorld(id) {
      if (!programs.has(id)) throw new Error(`Monde inconnu : ${id}`);
      state.worldId = id;
    },
    setReality(v) { state.reality = Math.min(1, Math.max(0, v)); },
    reveal() { state.revealStart = (performance.now() - state.t0) / 1000; },
    start() {
      if (state.running) return;
      state.running = true;
      state.raf = requestAnimationFrame(render);
    },
    stop() {
      state.running = false;
      cancelAnimationFrame(state.raf);
    },
    capture(type = 'image/jpeg', quality = 0.92) {
      return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    },
  };
}

function buildProgram(gl, world) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER, 'vertex');
  const fs = compile(gl, gl.FRAGMENT_SHADER, PRELUDE + world.frag + MAIN, world.id);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Link ${world.id}: ${gl.getProgramInfoLog(program)}`);
  }
  const u = {};
  for (const name of ['cam', 'res', 'time', 'reality', 'reveal', 'uvScale', 'uvOffset']) {
    u[name] = gl.getUniformLocation(program, `u_${name}`);
  }
  return { program, aPos: gl.getAttribLocation(program, 'a_pos'), u };
}

function compile(gl, type, src, label) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(`Shader ${label}: ${gl.getShaderInfoLog(s)}`);
  }
  return s;
}
