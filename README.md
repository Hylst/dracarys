# Dracarys

Sanctuaire du Dragon 3D servi sur https://games.hylst.fr/dracarys/.

## Contenu

Cinq morphologies de dragon (Titan cornu, Wyverne brasier, Drake sylvestre,
Serpent boréal, Dragon-mirage) dans un sanctuaire flottant. Chaque variante a
sa structure, ses proportions, ses os, ses ailes et son animation. Le souffle de
feu se déclenche au clic, au toucher ou avec la barre d'espace ; le rugissement
avec R. La caméra orbite se manipule à la souris ou au doigt, le mode cinéma
fait le tour automatiquement et le mode libre reste au clavier et à la souris.

## Build

```bash
npm ci
npm run build
```

Le build est dans `dist/`, avec un `index.html` mono-fichier, les polices, les
icônes et l'image Open Graph. Aucune ressource externe n'est chargée au runtime.

## Polices

Fraunces, Fragment Mono et Plus Jakarta Sans sont servies localement, avec
leurs licences OFL dans `public/fonts/licenses/`.

## Crédits

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés
par IA.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
