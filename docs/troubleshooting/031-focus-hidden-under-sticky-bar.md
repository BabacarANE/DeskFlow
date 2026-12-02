# 031 — Le focus clavier passait sous la barre supérieure sur mobile
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
En remontant la liste au clavier à 375 × 600, des éléments focalisés étaient entièrement masqués : le focus devenait invisible.

## Contexte
Trouvé par l’audit de la refonte visuelle (navigation au clavier sous 1024 px).

## Cause racine
La nouvelle barre supérieure est `sticky` et la page n’avait aucune marge de défilement.

## Solution
`scroll-padding-top: 4rem` sous 1024 px.

## Pour l’éviter
Test de la feuille de style comparant cette marge à la hauteur de la barre.

Ce correctif a lui-même fait sauter la page : voir [034](034-page-jumps-when-focus-enters-sticky-bar.md).
