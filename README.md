# RealityShift

Prototype de réalité alternative pour téléphone : la caméra arrière est retransformée en direct en mondes stylisés (néon, blocs, code, dessin animé, thermique, plan holographique, rêve), avec un curseur pour doser la part de réel et un bouton pour voir la réalité à la demande.

Tout tourne dans le navigateur du téléphone (WebGL2) : pas de serveur, pas d'installation.

## Utilisation

- Ouvre la page en **HTTPS** (GitHub Pages) sur ton téléphone ; la caméra se lance automatiquement.
- **Glisser gauche/droite** : changer de monde.
- **Curseur** : part de réel mélangée au monde (0–100 %).
- **Bouton « Réel » (maintenir)** : la réalité revient tant que tu appuies.
- **Glitch auto** : une déchirure laisse voir le réel toutes les 5 à 11 s.
- **Double-tap** : masquer/afficher l'interface.
- **Rond** : capture de l'image (partage ou téléchargement).
- `?demo` dans l'URL : scène de synthèse, sans caméra.

## Lancer en local

```bash
python3 -m http.server 5178
```

Puis http://localhost:5178/?demo (la caméra fonctionne aussi en local sur l'ordinateur, mais sur un téléphone il faut du HTTPS).

## Structure

```
engine/                 # Moteur portable, sans interface
  reality-engine.js     # createRealityEngine({ canvas, worlds })
  glsl-common.js        # Préambule GLSL partagé (sobel, bruit, mélange réel, glitch)
  demo-source.js        # Scène animée de remplacement
  worlds/*.js           # Un fichier = un monde (shader fragment)
index.html, app.js, styles.css   # Interface téléphone
```

## Réutiliser le moteur ailleurs

```js
import { createRealityEngine } from './engine/reality-engine.js';
import { WORLDS } from './engine/worlds/index.js';

const engine = createRealityEngine({ canvas, worlds: WORLDS });
engine.setSource(videoOrCanvasOrImage);
engine.setWorld('neon-grid');
engine.setReality(0.2);   // 0 = virtuel pur, 1 = réel pur
engine.reveal();          // balayage glitch vers le réel
engine.start();
```

Le moteur ne dépend que d'un `<canvas>` WebGL2 et d'une source d'image : il peut être branché sur une WebView, un casque, ou le flux des lunettes connectées.

## Ajouter un monde

Créer `engine/worlds/mon-monde.js` :

```js
export default {
  id: 'mon-monde', name: 'Mon Monde', code: 'MM-08',
  tagline: 'Description courte', accent: '#ff00aa',
  frag: `vec3 world(vec2 uv) { return vec3(1.0) - cam(uv); }`,
};
```

puis l'ajouter à `engine/worlds/index.js`. Fonctions disponibles dans le shader : `cam(uv)`, `luma(c)`, `sobel(uv, px(k))`, `noise(p)`, `hash(p)`, `rgb2hsv`, `hsv2rgb`, uniforms `u_time`, `u_res`.
