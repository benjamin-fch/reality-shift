// Heat vision: light and contours mapped to a false-colour thermal scale.
export default {
  id: 'thermal',
  name: 'Thermal',
  code: 'TH-05',
  tagline: 'Tu vois la chaleur, pas la lumière',
  accent: '#ffb020',
  frag: `
vec3 heatmap(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 a = vec3(0.02, 0.0, 0.12);
  vec3 b = vec3(0.45, 0.0, 0.65);
  vec3 c = vec3(0.95, 0.12, 0.25);
  vec3 d = vec3(1.0, 0.62, 0.05);
  vec3 e = vec3(1.0, 1.0, 0.85);
  if (t < 0.25) return mix(a, b, t / 0.25);
  if (t < 0.5)  return mix(b, c, (t - 0.25) / 0.25);
  if (t < 0.78) return mix(c, d, (t - 0.5) / 0.28);
  return mix(d, e, (t - 0.78) / 0.22);
}

vec3 world(vec2 uv) {
  vec2 d = px(3.0);
  float l = (luma(cam(uv)) * 2.0 + luma(cam(uv + d)) + luma(cam(uv - d))
           + luma(cam(uv + d * vec2(1, -1))) + luma(cam(uv + d * vec2(-1, 1)))) / 6.0;
  vec3 c = cam(uv);
  // Warm tones read hotter, like skin.
  float warmth = clamp(c.r - c.b, 0.0, 1.0);
  float heat = l * 0.75 + warmth * 0.6 + sobel(uv, px(2.0)) * 0.25;
  heat += (noise(uv * 40.0 + u_time * 2.0) - 0.5) * 0.04;
  vec3 col = heatmap(heat);
  // Faint sensor lines.
  col *= 0.93 + 0.07 * step(0.5, fract(uv.y * u_res.y / 3.0));
  return col;
}`,
};
