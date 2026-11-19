// Block world: everything snaps to bevelled cubes in a fixed game palette.
export default {
  id: 'voxel',
  name: 'Voxel',
  code: 'VX-02',
  tagline: 'Le monde rebâti en blocs',
  accent: '#7ddc4a',
  frag: `
const int PAL_N = 14;
const vec3 PAL[14] = vec3[14](
  vec3(0.09, 0.08, 0.10),  // obsidian
  vec3(0.95, 0.95, 0.92),  // snow
  vec3(0.49, 0.86, 0.29),  // grass
  vec3(0.22, 0.52, 0.18),  // leaves
  vec3(0.55, 0.37, 0.22),  // dirt
  vec3(0.34, 0.22, 0.14),  // wood
  vec3(0.52, 0.52, 0.55),  // stone
  vec3(0.30, 0.30, 0.34),  // cobble
  vec3(0.25, 0.48, 0.95),  // water
  vec3(0.53, 0.78, 1.00),  // sky
  vec3(0.93, 0.84, 0.55),  // sand
  vec3(1.00, 0.45, 0.10),  // lava
  vec3(0.62, 0.30, 0.85),  // amethyst
  vec3(0.86, 0.20, 0.25)   // redstone
);

vec3 world(vec2 uv) {
  float across = 46.0;
  vec2 cells = vec2(across, across * u_res.y / u_res.x);
  vec2 g = uv * cells;
  vec2 id = floor(g);
  vec2 f = fract(g);
  vec2 cuv = (id + 0.5) / cells;

  vec3 c = cam(cuv);
  float l = luma(c);
  c = clamp(mix(vec3(l), c, 1.9), 0.0, 1.0);

  vec3 best = PAL[0];
  float bd = 1e9;
  for (int i = 0; i < PAL_N; i++) {
    vec3 dd = c - PAL[i];
    float dist = dot(dd, dd);
    if (dist < bd) { bd = dist; best = PAL[i]; }
  }

  // Per-block texture noise + bevel.
  float tex = 0.92 + 0.16 * hash(id + floor(f * 4.0) * 0.37);
  float bev = 1.0;
  if (f.x < 0.09 || f.y > 0.91) bev = 1.22;
  if (f.x > 0.91 || f.y < 0.09) bev = 0.62;
  return best * tex * bev;
}`,
};
