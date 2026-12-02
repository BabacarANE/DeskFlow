# 034 — La page remontait quand le focus arrivait dans la barre supérieure (mobile)
Date : 2026-12-02 · Phase : 5 · Composant : Web · Lien : branche `fix/p5-redesign-followups`

## Symptôme
À 375 × 600, sur `/tickets` défilée à 900 px, ouvrir le menu faisait passer le défilement à 596 px, et le fermer (voile, Échap, Maj+Tab) ou franchir 1024 px le déplaçait encore.

## Contexte
Second audit de la refonte visuelle ; correctif de l’entrée 031.

## Cause racine
`scroll-padding-top: 4rem` (entrée 031) s’applique aussi quand le focus entre dans la barre, toujours visible : le navigateur pousse l’élément à 64 px et la page défile. Mesuré sur `main` : 596 px à l’arrivée du focus sur le bouton « Menu », 292 px à la fermeture par Échap.

## Solution
`html:has(.shell-header :focus) { scroll-padding-top: 0; }` dans `shell.css`. Par précaution, le premier lien du tiroir reçoit aussi `focus({ preventScroll: true })` : un second défilement par ce lien, translaté hors écran, a été observé par l’agent frontend mais pas reproduit à l’audit.

## Pour l’éviter
Test Playwright `web/e2e/sticky-bar-focus.spec.ts` (défilement stable, aucun élément focalisé sous la barre). Avec Playwright, `Locator.click()` défile lui-même la cible et masque le bug : le test clique à la souris aux coordonnées du bouton.
