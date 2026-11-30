# 032 — Avec un grand texte sur écran étroit, le bouton « Menu » sortait de l’écran
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
À 320 px de large, les contrôles de la barre allaient jusqu’à x = 371 (police de 24 px) et x = 493 (32 px) ; la partie hors écran était coupée par `overflow-x: clip`.

## Contexte
Trouvé en vérifiant la correction 031 avec une taille de police par défaut agrandie.

## Cause racine
La marque, la cloche et le bouton de menu ne tenaient pas sur une ligne.

## Solution
Sous `17.5em`, la marque est masquée visuellement et les espacements sont réduits ; les contrôles s’arrêtent à x = 314 et x = 312.

## Pour l’éviter
Refaire la mesure avec une police agrandie quand la barre change. Pas de test automatisé.
