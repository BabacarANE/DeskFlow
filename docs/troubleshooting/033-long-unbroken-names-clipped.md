# 033 — Un nom très long sans espace était coupé et inaccessible
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
Avec une catégorie de 60 caractères sans espace, le détail d’un ticket débordait jusqu’à 1543 px sur un écran de 1440 px, et l’administration des catégories débordait de 320 à 414 px. Le texte coupé ne pouvait pas être atteint.

## Contexte
Trouvé par l’audit de la refonte visuelle.

## Cause racine
Les mots sans espace ne passaient pas à la ligne, et `overflow-x: clip` masquait le débordement.

## Solution
Autoriser la coupure des mots (`break-words`, `min-w-0`) sur les métadonnées du ticket, les noms de catégorie et les messages.

## Pour l’éviter
Vérifier les débordements avec `overflow-x: clip` neutralisé et des noms longs. Pas de test automatisé.
