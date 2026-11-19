// Synthwave city: reality becomes glowing outlines over a night sky,
// with an endless perspective grid rolling under your feet.
export default {
  id: 'neon-grid',
  name: 'Neon Grid',
  code: 'NG-01',
  tagline: 'La ville en néon, un sol de lumière sous tes pieds',
  accent: '#19f0ff',
  frag: `
vec3 world(vec2 uv) {
  vec2 d = px(1.5);
  float e = sobel(uv, d);
  float glow = 0.0;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472;
    glow += sobel(uv + vec2(cos(a), sin(a)) * d * 5.0, d);
  }
  glow /= 6.0;

  vec3 cyan = vec3(0.0, 0.95, 1.0);
  vec3 pink = vec3(1.0, 0.15, 0.85);
  vec3 edgeCol = mix(pink, cyan, clamp(uv.y + 0.25 * sin(u_time * 0.6 + uv.x * 3.0), 0.0, 1.0));

  float l = luma(cam(uv));
  vec3 sky = mix(vec3(0.10, 0.0, 0.18), vec3(0.01, 0.0, 0.05), uv.y);
  vec3 col = sky + vec3(0.06, 0.0, 0.10) * l;

  // Floor grid below the horizon.
  float h = 0.42;
  float dy = h - uv.y;
  if (dy > 0.0) {
    float z = 0.35 / dy;
    float gx = (uv.x - 0.5) * z * 5.0;
    float gz = z * 1.5 + u_time * 1.2;
    float lx = 1.0 - smoothstep(0.0, fwidth(gx) * 1.5, abs(fract(gx + 0.5) - 0.5));
    float lz = 1.0 - smoothstep(0.0, fwidth(gz) * 1.5, abs(fract(gz + 0.5) - 0.5));
    float grid = max(lx, lz) * smoothstep(0.0, 0.18, dy);
    col += pink * grid * 0.45;
  }
  // Horizon glow.
  col += pink * smoothstep(0.06, 0.0, abs(uv.y - h)) * 0.35;

  col += edgeCol * (e * 1.4 + glow * 0.9);
  col *= 0.88 + 0.12 * sin(uv.y * u_res.y * 1.4);
  return col;
}`,
};
