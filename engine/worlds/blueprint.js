// Holographic blueprint: a wireframe survey of the room with contour lines.
export default {
  id: 'blueprint',
  name: 'Holo Plan',
  code: 'HP-06',
  tagline: 'Un plan holographique de ce qui t’entoure',
  accent: '#8fd3ff',
  frag: `
vec3 world(vec2 uv) {
  vec3 paper = vec3(0.02, 0.10, 0.26);
  vec2 p = uv * u_res;
  float minor = max(step(fract(p.x / 24.0), 1.5 / 24.0), step(fract(p.y / 24.0), 1.5 / 24.0));
  float major = max(step(fract(p.x / 120.0), 2.0 / 120.0), step(fract(p.y / 120.0), 2.0 / 120.0));
  vec3 col = paper + vec3(0.05, 0.12, 0.2) * minor + vec3(0.06, 0.14, 0.22) * major;

  float l = luma(cam(uv));
  // Topographic contour lines from brightness.
  float iso = fract(l * 9.0);
  float contour = smoothstep(0.08, 0.0, min(iso, 1.0 - iso));
  col += vec3(0.25, 0.55, 0.9) * contour * 0.55;

  float e = sobel(uv, px(1.3));
  col += vec3(0.75, 0.95, 1.0) * smoothstep(0.15, 0.5, e);

  // Hologram flicker and scan band.
  float scan = smoothstep(0.03, 0.0, abs(fract(uv.y * 0.5 - u_time * 0.12) - 0.5));
  col += vec3(0.3, 0.8, 1.0) * scan * 0.25;
  col *= 0.94 + 0.06 * noise(vec2(u_time * 18.0, uv.y * 3.0));
  return col;
}`,
};
