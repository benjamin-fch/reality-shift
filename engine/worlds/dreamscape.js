// Dreamscape: scans the room's depth, then rebuilds every surface as something else.
// Floor -> glowing tiled lake, walls -> bioluminescent crystal, objects -> liquid gold,
// ceiling and far space -> nebula sky. Same shapes, nothing real left.
export default {
  id: 'dreamscape',
  name: 'Dreamscape',
  code: 'DS-08',
  tagline: 'La pièce est scannée puis reconstruite en monde onirique',
  accent: '#6ff7d2',
  needsDepth: true,
  frag: `
float D(vec2 uv) { return depthAt(uv); }

// Voronoi: x = distance to nearest seed, y = distance to border, zw = cell id.
vec4 voronoi(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float md = 8.0; vec2 mr = vec2(0.0), mg = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = vec2(hash(n + g), hash(n + g + 17.3));
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float border = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j));
    vec2 o = vec2(hash(n + g), hash(n + g + 17.3));
    vec2 r = g + o - f;
    if (dot(mr - r, mr - r) > 0.00001) border = min(border, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec4(sqrt(md), border, n + mg);
}

vec3 sky(vec2 uv, float far) {
  vec2 q = uv * vec2(u_res.x / u_res.y, 1.0) * 2.5;
  float neb = noise(q + u_time * 0.03) * 0.6 + noise(q * 2.3 - u_time * 0.02) * 0.4;
  vec3 col = mix(vec3(0.03, 0.01, 0.10), vec3(0.35, 0.05, 0.45), neb);
  col = mix(col, vec3(0.05, 0.35, 0.45), smoothstep(0.55, 0.9, noise(q * 1.4 + 9.0)) * 0.6);
  vec2 sp = uv * u_res / 3.0;
  float s = hash(floor(sp));
  float twinkle = 0.6 + 0.4 * sin(u_time * 3.0 + s * 40.0);
  col += vec3(1.0, 0.95, 0.9) * step(0.996, s) * twinkle;
  return col;
}

vec3 world(vec2 uv) {
  float aspect = u_res.x / u_res.y;
  // Slopes measured over ~1% of the screen, independent of resolution.
  vec2 e = vec2(0.012 / aspect, 0.012);
  float d = D(uv);
  float dx = D(uv + vec2(e.x, 0.0)) - D(uv - vec2(e.x, 0.0));
  float dy = D(uv + vec2(0.0, e.y)) - D(uv - vec2(0.0, e.y));
  vec3 n = normalize(vec3(-dx * 18.0, -dy * 18.0, 1.0));
  float far = 1.0 - d;
  float z = 0.2 + far * 3.0;

  // Local relief: what sticks out from its surroundings is an object.
  vec2 r = px(28.0);
  float around = (D(uv + vec2(r.x, 0.0)) + D(uv - vec2(r.x, 0.0)) + D(uv + vec2(0.0, r.y)) + D(uv - vec2(0.0, r.y))) * 0.25;
  float objW = smoothstep(0.025, 0.07, d - around);

  float floorW = smoothstep(0.12, 0.4, n.y) * smoothstep(0.65, 0.3, uv.y);
  float ceilW = smoothstep(0.12, 0.4, -n.y) * smoothstep(0.5, 0.8, uv.y);
  float skyW = smoothstep(0.72, 0.95, far);

  vec3 L = normalize(vec3(cos(u_time * 0.4) * 0.8, 0.7, 0.6));
  float diff = max(dot(n, L), 0.0);

  // Floor: luminous tiled lake receding to the horizon.
  vec2 fp = vec2((uv.x - 0.5) * z * 5.0 * aspect, z * 5.0);
  vec2 tile = abs(fract(fp) - 0.5);
  float tline = smoothstep(0.47, 0.5, max(tile.x, tile.y));
  float pulse = smoothstep(0.15, 0.0, abs(fract(fp.y * 0.25 - u_time * 0.35) - 0.5));
  float ripple = sin(length(fp - vec2(0.0, 2.0)) * 6.0 - u_time * 2.0) * 0.5 + 0.5;
  vec3 floorCol = mix(vec3(0.02, 0.05, 0.12), vec3(0.05, 0.18, 0.28), ripple * 0.5);
  floorCol += vec3(0.25, 1.0, 0.85) * tline * (0.35 + pulse);
  floorCol += sky(vec2(uv.x, 1.0 - uv.y), far) * 0.25; // reflection

  // Walls: faceted bioluminescent crystal. Colour follows distance
  // (near = magenta, far = deep teal) so every shape stays readable.
  vec2 wp = uv * vec2(aspect, 1.0) * (11.0 + far * 22.0) + n.xy * 0.4;
  vec4 v = voronoi(wp);
  float cellHue = hash(v.zw);
  vec3 nearCol = vec3(0.95, 0.30, 0.70);
  vec3 midCol = vec3(0.45, 0.20, 0.90);
  vec3 farCol = vec3(0.05, 0.45, 0.65);
  vec3 crystal = d > 0.5 ? mix(midCol, nearCol, (d - 0.5) * 2.0) : mix(farCol, midCol, d * 2.0);
  crystal *= 0.8 + 0.4 * cellHue;
  vec3 facetN = normalize(n + vec3(hash(v.zw + 3.1) - 0.5, hash(v.zw + 7.7) - 0.5, 0.0) * 0.35);
  float facetLight = max(dot(facetN, L), 0.0);
  float glowPulse = 0.5 + 0.5 * sin(u_time * 1.5 + cellHue * 12.0);
  vec3 wallCol = crystal * (0.3 + facetLight * 0.85);
  wallCol += vec3(0.5, 1.0, 0.95) * smoothstep(0.05, 0.0, v.y) * (0.15 + 0.35 * glowPulse);
  // Depth contour lines wrap around the shapes.
  float iso = abs(fract(d * 14.0) - 0.5);
  wallCol += vec3(0.6, 1.0, 0.95) * smoothstep(0.06, 0.0, iso) * 0.35;

  // Objects: liquid gold with a teal rim.
  float fres = pow(1.0 - n.z, 2.0);
  vec3 env = mix(vec3(0.25, 0.08, 0.35), vec3(1.0, 0.78, 0.35), n.y * 0.5 + 0.5);
  vec3 objCol = env * (0.35 + diff * 0.9);
  objCol += vec3(1.0, 0.95, 0.8) * pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0);
  objCol += vec3(0.3, 1.0, 0.9) * fres * 1.2;

  vec3 col = wallCol;
  col = mix(col, floorCol, floorW);
  col = mix(col, sky(uv, far), max(ceilW, skyW));
  col = mix(col, objCol, objW * (1.0 - skyW));

  // Depth fog, silhouette rims, floating motes.
  col = mix(col, vec3(0.18, 0.06, 0.32), smoothstep(0.45, 1.0, far) * 0.55);
  float rim = smoothstep(0.1, 0.25, length(vec2(dx, dy)));
  col += vec3(0.6, 1.0, 0.95) * rim * 0.8;
  vec2 mp = uv * vec2(aspect, 1.0) * 26.0 + vec2(0.0, u_time * 0.25);
  float mote = smoothstep(0.08, 0.0, length(fract(mp) - 0.5)) * step(0.92, hash(floor(mp)));
  col += vec3(0.8, 1.0, 0.9) * mote * (0.3 + d);
  // Ambient sonar pulse travelling into the distance.
  col += vec3(0.3, 1.0, 0.85) * smoothstep(0.015, 0.0, abs(far - fract(u_time * 0.12))) * 0.35;

  // Scan-in: reality is swept away from near to far.
  float front = u_worldTime * 0.5 - 0.05;
  float done = smoothstep(front + 0.02, front - 0.04, far);
  float band = smoothstep(0.05, 0.0, abs(far - front));
  vec3 raw = cam(uv) * vec3(0.35, 0.55, 0.7);
  raw += vec3(0.2, 0.9, 0.8) * smoothstep(0.08, 0.0, abs(fract(far * 18.0) - 0.5) - 0.42) * 0.25;
  col = mix(raw, col, done);
  col += vec3(0.5, 1.0, 0.9) * band * 1.4;
  return col;
}`,
};
