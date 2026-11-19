// Cel-shaded anime: flat saturated colour bands, ink outlines, halftone shadows.
export default {
  id: 'anime',
  name: 'Cel Shade',
  code: 'CS-04',
  tagline: 'Tout devient dessin animé, encre et aplats',
  accent: '#ff7ab6',
  frag: `
vec3 world(vec2 uv) {
  vec2 d = px(1.0);
  vec3 c = (cam(uv) * 4.0 + cam(uv + d * vec2(2, 0)) + cam(uv - d * vec2(2, 0))
          + cam(uv + d * vec2(0, 2)) + cam(uv - d * vec2(0, 2))) / 8.0;

  vec3 hsv = rgb2hsv(c);
  hsv.x = fract(hsv.x + 0.02 * sin(u_time * 0.3));
  hsv.y = clamp(hsv.y * 1.7 + 0.08, 0.0, 1.0);
  float v = hsv.z;
  hsv.z = v < 0.22 ? 0.18 : v < 0.48 ? 0.5 : v < 0.75 ? 0.78 : 1.0;
  vec3 col = hsv2rgb(hsv);

  // Halftone dots in the shadows.
  vec2 hp = mat2(0.707, -0.707, 0.707, 0.707) * (uv * u_res) / 7.0;
  float dotR = length(fract(hp) - 0.5);
  float shade = smoothstep(0.55, 0.15, v);
  col *= 1.0 - 0.45 * step(dotR, shade * 0.55);

  // Ink outlines.
  float e = sobel(uv, px(1.6));
  float ink = smoothstep(0.18, 0.38, e);
  return mix(col, vec3(0.06, 0.03, 0.08), ink);
}`,
};
