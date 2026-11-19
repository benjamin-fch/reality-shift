// Code world: the scene is rewritten as falling glyphs, brightness = light.
export default {
  id: 'glyph-rain',
  name: 'Glyph Rain',
  code: 'GR-03',
  tagline: 'La réalité réécrite en code qui tombe',
  accent: '#3bff7a',
  frag: `
vec3 world(vec2 uv) {
  float s = max(1.0, u_res.y / 820.0);
  vec2 cell = vec2(10.0, 14.0) * s;
  vec2 p = uv * u_res;
  vec2 id = floor(p / cell);
  vec2 f = fract(p / cell);
  vec2 cuv = (id + 0.5) * cell / u_res;

  float l = luma(cam(cuv));
  float e = sobel(cuv, px(2.0));

  // 5x7 procedural glyph, mirrored for a symbol-like look.
  vec2 gp = floor(f * vec2(7.0, 9.0)) - vec2(1.0, 1.0);
  float inside = step(0.0, gp.x) * step(gp.x, 4.0) * step(0.0, gp.y) * step(gp.y, 6.0);
  float gx = min(gp.x, 4.0 - gp.x);
  float tick = floor(u_time * (1.5 + hash(id.xx + 3.0) * 6.0));
  float bit = step(0.48, hash(id * 1.31 + vec2(gx, gp.y) * 7.13 + tick * 0.17)) * inside;

  // Falling rain per column.
  float speed = 0.25 + hash(vec2(id.x, 11.0)) * 0.6;
  float r = fract(uv.y + u_time * speed * 0.35 + hash(vec2(id.x, 5.0)));
  float trail = pow(r, 2.5);
  float head = smoothstep(0.985, 1.0, r);

  float intensity = clamp(l * 1.25 + e * 1.8, 0.0, 1.0) * (0.3 + 0.7 * trail);
  vec3 green = vec3(0.15, 1.0, 0.45);
  vec3 col = vec3(0.0, 0.03, 0.01) + green * bit * intensity;
  col += vec3(0.85, 1.0, 0.9) * bit * head * (0.4 + l);
  return col;
}`,
};
