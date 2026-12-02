# 029 — Menu mobile : le focus restait sur le bouton quand les animations sont réduites
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
Avec `prefers-reduced-motion: reduce`, ouvrir le tiroir laissait le focus sur le bouton « Menu » (4 essais sur 4).

## Contexte
Trouvé par l’audit de la refonte visuelle, avant la pull request.

## Cause racine
La règle `transition-duration: 0.01ms` appliquée à `*` crée une transition sur toutes les propriétés ; le tiroir est encore en `visibility: hidden` au moment de l’appel à `focus()`.

## Solution
Remplacer cette durée par `transition: none !important`.

## Pour l’éviter
Test dans `web/src/app/app-drawer.spec.ts`. Il contrôle la feuille de style : jsdom n’exécute pas les transitions.
