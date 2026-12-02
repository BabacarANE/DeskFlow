# 034 — La page remontait quand le focus arrivait dans la barre supérieure (mobile)
Date : 2026-12-02 · Phase : 5 · Composant : Web · Lien : branche `fix/p5-redesign-followups`

## Symptôme
À 375 × 600, sur `/tickets` défilée à 900 px, ouvrir le menu faisait passer le défilement à 596 px, et le fermer (voile, Échap, Maj+Tab) ou franchir 1024 px le déplaçait encore.

## Contexte
Second audit de la refonte visuelle ; correctif de l’entrée 031.

## Cause racine
Deux causes. 1) `scroll-padding-top: 4rem` (entrée 031) s’applique aussi quand le focus entre dans la barre, toujours visible : le navigateur pousse l’élément à 64 px. 2) Ouvrir le menu appelait `focus()` sur un lien du tiroir encore translaté hors écran, ce qui fait défiler la page indépendamment de la marge.

## Solution
`html:has(.shell-header :focus) { scroll-padding-top: 0; }` dans `shell.css`, et `focus({ preventScroll: true })` sur le premier lien du tiroir.

## Pour l’éviter
Test Playwright `web/e2e/sticky-bar-focus.spec.ts` (défilement stable, aucun élément focalisé sous la barre). Avec Playwright, `Locator.click()` défile lui-même la cible et masque le bug : le test clique à la souris aux coordonnées du bouton.
