---
project: RealityShift
owner: benjamin
created: 2026-11-19
stack: [html, javascript, webgl2]
status: active
---

# RealityShift — Contexte projet

> Lire `/Users/benjamin/IA/00-System/00-MASTER.md` en priorité pour les règles workspace.

## Objectif
Prototype téléphone : la caméra est transformée en direct en mondes stylisés (esprit Ready Player One), avec une part de réel réglable pour pouvoir marcher. Le moteur (`engine/`) doit rester réutilisable ailleurs (lunettes, casque). Suite logicielle de `LunettesConnectees`.

## Stack (détectée)
HTML/CSS/JS vanilla, modules ES, WebGL2 (GLSL ES 3.00). Aucun build. Seule dépendance : transformers.js 3.8.1 (CDN jsDelivr) + modèle onnx-community/depth-anything-v2-small, chargés uniquement par le monde Dreamscape.

## Commandes
- Local : `python3 -m http.server 5178` puis `http://localhost:5178/?demo`
- Téléphone : GitHub Pages (HTTPS obligatoire pour la caméra)

## Conventions
- Langue : anglais dans le code, français dans les échanges et commits
- `engine/` ne touche jamais au DOM hors du canvas : toute UI va dans `app.js`
- Un monde = un fichier `engine/worlds/*.js` exposant `vec3 world(vec2 uv)`

## Décisions locales
- 2026-11-19 — Tout dans le navigateur (WebGL2), pas de serveur Python : HTTPS + PC allumé trop contraignants pour un test au téléphone.
- 2026-11-19 — Artefact claude.ai écarté : la caméra n'y est pas disponible ; hébergement via GitHub Pages.
- 2026-12-01 — Monde « scan » (Dreamscape) : profondeur estimée sur l'appareil (Depth Anything V2 small, Web Worker) plutôt que génération d'image par IA externe — en direct, gratuit, aucune image envoyée.

## Liens
- Registry : `/Users/benjamin/IA/01-Governance/company/registry.md`
- Mémoire : `/Users/benjamin/IA/03-Brain/memory/`
