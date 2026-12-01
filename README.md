# RealityShift

Prototype de réalité alternative pour téléphone : la caméra arrière est retransformée en direct en mondes stylisés (pièce scannée et reconstruite, néon, blocs, code, dessin animé, thermique, plan holographique, rêve), avec un curseur pour doser la part de réel et un bouton pour voir la réalité à la demande.

Tout tourne dans le navigateur du téléphone (WebGL2) : pas de serveur, pas d'installation.

## Utilisation

- Ouvre la page en **HTTPS** (GitHub Pages) sur ton téléphone ; la caméra se lance automatiquement.
- **Glisser gauche/droite** : changer de monde.
- **Curseur** : part de réel mélangée au monde (0–100 %).
- **Bouton « Réel » (maintenir)** : la réalité revient tant que tu appuies.
- **Glitch auto** : une déchirure laisse voir le réel toutes les 5 à 11 s.
- **Double-tap** : masquer/afficher l'interface.
- **Rond** : capture de l'image (partage ou téléchargement).
- `?demo` dans l'URL : scène de synthèse sans caméra (pièce intérieure ; `?demo=street` pour la rue).

## Dreamscape (monde « scan »)

Le monde DS-08 estime la profondeur de chaque point de l'image avec **Depth Anything V2 (small)**, exécuté dans un Web Worker sur le téléphone (WebGPU, sinon CPU). Rien ne quitte l'appareil : seuls les poids du modèle sont téléchargés au premier lancement (~50 Mo en GPU, ~27 Mo en CPU), puis mis en cache. La pièce est ensuite reconstruite : sol → lac de dalles lumineuses, murs → cristal bioluminescent coloré selon la distance, objets en relief → or liquide, plafond et lointain → nébuleuse. Le compteur « Scan » affiche le téléchargement puis le temps de calcul par image.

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
  depth-estimator.js    # Envoie les images au worker, reçoit la carte de profondeur
  depth-worker.js       # Depth Anything V2 via transformers.js (Web Worker)
  demo-source.js        # Scènes animées de remplacement (rue, pièce)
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

puis l'ajouter à `engine/worlds/index.js`. Fonctions disponibles dans le shader : `cam(uv)`, `luma(c)`, `sobel(uv, px(k))`, `noise(p)`, `hash(p)`, `rgb2hsv`, `hsv2rgb`, uniforms `u_time`, `u_res`, `u_worldTime`. Avec `needsDepth: true`, le monde reçoit aussi la profondeur : `depthAt(uv)` (1 = proche, 0 = loin).
