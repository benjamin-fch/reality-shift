// World registry. To add a world: create a file exporting
// { id, name, code, tagline, accent, frag } and add it to this list.
import neonGrid from './neon-grid.js';
import voxel from './voxel.js';
import glyphRain from './glyph-rain.js';
import anime from './anime.js';
import thermal from './thermal.js';
import blueprint from './blueprint.js';
import prism from './prism.js';
import dreamscape from './dreamscape.js';

export const WORLDS = [dreamscape, neonGrid, voxel, glyphRain, anime, thermal, blueprint, prism];
