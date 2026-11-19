// Dream prism: liquid space, colours cycling with depth, outlines stay put.
export default {
  id: 'prism',
  name: 'Prism Dream',
  code: 'PD-07',
  tagline: 'Un rêve liquide aux couleurs qui coulent',
  accent: '#c58bff',
  frag: `
vec3 world(vec2 uv) {
  float t = u_time * 0.25;
  vec2 q = uv * 3.0;
  vec2 warp = vec2(noise(q + t), noise(q + vec2(5.2, 1.3) - t)) - 0.5;
  vec2 wuv = uv + warp * 0.045;

  vec3 c = cam(wuv);
  float l = luma(c);
  float hue = fract(l * 1.6 + uv.y * 0.3 + u_time * 0.05 + warp.x);
  vec3 col = hsv2rgb(vec3(hue, 0.65, 0.35 + l * 0.75));

  // Chromatic fringe on edges.
  float e = sobel(uv, px(1.4));
  vec2 o = px(4.0);
  vec3 fringe = vec3(sobel(uv + o, px(1.4)), e, sobel(uv - o, px(1.4)));
  col += fringe * vec3(1.0, 0.8, 1.2) * 0.9;
  return col;
}`,
};
