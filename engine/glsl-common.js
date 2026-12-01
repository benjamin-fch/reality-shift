// Shared GLSL prelude + main(). Each world only provides `vec3 world(vec2 uv)`.
// Coordinates: uv in [0,1], origin bottom-left, covering the output canvas.

export const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

export const PRELUDE = `#version 300 es
precision highp float;

uniform sampler2D u_cam;
uniform vec2  u_res;       // output size in px
uniform float u_time;      // seconds
uniform float u_reality;   // 0 = full virtual, 1 = full reality
uniform float u_reveal;    // glitch sweep position (0..1), < -0.5 = off
uniform vec2  u_uvScale;   // cover-fit of the camera into the canvas
uniform vec2  u_uvOffset;
uniform sampler2D u_depth;  // relative closeness map (1 = near), rows top-down
uniform float u_depthReady; // 0 = no real depth yet (fallback guess), 1 = model depth
uniform float u_worldTime;  // seconds since the world was entered or rescanned

in vec2 v_uv;
out vec4 outColor;

vec2 camUV(vec2 uv) { return clamp(uv * u_uvScale + u_uvOffset, 0.0, 1.0); }
vec3 cam(vec2 uv)   { return texture(u_cam, camUV(uv)).rgb; }
float luma(vec3 c)  { return dot(c, vec3(0.299, 0.587, 0.114)); }

// Closeness in [0,1]: 1 = near the camera, 0 = far away.
// Before the depth model answers, falls back to a floor-plane guess.
float depthAt(vec2 uv) {
  vec2 c = camUV(uv);
  float real = texture(u_depth, vec2(c.x, 1.0 - c.y)).r;
  float guess = clamp(0.85 - uv.y * 0.75 + (luma(cam(uv)) - 0.5) * 0.08, 0.0, 1.0);
  return mix(guess, real, u_depthReady);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

// One pixel in uv space, scaled by k.
vec2 px(float k) { return k / u_res; }

// Sobel edge magnitude on the camera luminance, roughly 0..1.
float sobel(vec2 uv, vec2 d) {
  float tl = luma(cam(uv + d * vec2(-1,  1)));
  float t  = luma(cam(uv + d * vec2( 0,  1)));
  float tr = luma(cam(uv + d * vec2( 1,  1)));
  float l  = luma(cam(uv + d * vec2(-1,  0)));
  float r  = luma(cam(uv + d * vec2( 1,  0)));
  float bl = luma(cam(uv + d * vec2(-1, -1)));
  float b  = luma(cam(uv + d * vec2( 0, -1)));
  float br = luma(cam(uv + d * vec2( 1, -1)));
  float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
  float gy = -bl - 2.0 * b - br + tl + 2.0 * t + tr;
  return clamp(length(vec2(gx, gy)) * 1.6, 0.0, 1.0);
}

vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * clamp(p - 1.0, 0.0, 1.0);
}

vec3 world(vec2 uv);
`;

export const MAIN = `
void main() {
  vec2 uv = v_uv;
  vec3 col = mix(world(uv), cam(uv), u_reality);

  // Glitch sweep: a horizontal band that tears through to reality.
  if (u_reveal > -0.5) {
    float d = abs(uv.y - u_reveal);
    float band = smoothstep(0.14, 0.0, d);
    float slice = hash(vec2(floor(uv.y * 70.0), floor(u_time * 24.0))) - 0.5;
    vec2 o = vec2(slice * 0.04 * band, 0.0);
    vec3 torn = vec3(cam(uv + o + vec2(0.006, 0.0)).r,
                     cam(uv + o).g,
                     cam(uv + o - vec2(0.006, 0.0)).b);
    col = mix(col, torn, band);
    col += vec3(0.2, 0.9, 1.0) * smoothstep(0.004, 0.0, abs(d - 0.14)) * 0.8;
  }

  outColor = vec4(col, 1.0);
}`;
