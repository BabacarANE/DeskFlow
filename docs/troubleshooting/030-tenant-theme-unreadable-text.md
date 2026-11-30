# 030 — Texte illisible avec certains thèmes d’entreprise
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
Avec un fond `#E6DFD3`, le texte atténué tombait à 4,15:1. Avec un fond `#101418`, la description et les échanges tombaient à 1,13:1. Les couleurs par défaut n’étaient pas touchées.

## Contexte
Trouvé par l’audit de la refonte visuelle en essayant un thème pâle et un thème sombre.

## Cause racine
La refonte avait sorti le contenu des cartes pour le poser sur la couleur de fond de l’entreprise, avec des couleurs de texte fixes.

## Solution
Dériver un fond lisible (`--tint-ground` : le fond choisi tel quel à partir d’une clarté OKLab de 0,86, sinon éclairci à 0,86, sa chroma diminuant jusqu’à disparaître à 0,76 et en dessous) et un texte atténué qui fonce avec lui.

Pendant ce correctif, l’aperçu du thème gardait le fond par défaut : `var(--color-ground)`, alias d’un `@theme inline`, était résolu sur `:root` (même famille que l’entrée 019). La portée `.theme-scope` utilise `var(--tint-ground)`.

## Pour l’éviter
`web/src/app/core/theme/derived-tints.spec.ts` refait le calcul sur 4 096 fonds et sur les cas nommés, et couvre l’aperçu.
