# 028 — Le lien « Aller au contenu » rechargeait la page et changeait d’écran
Date : 2026-11-30 · Phase : 5 · Composant : Web · Lien : branche `feat/p5-redesign`

## Symptôme
Sur `/kb`, activer le lien « Aller au contenu » rechargeait toute l’application et affichait `/tickets` au lieu d’amener au contenu.

## Contexte
Trouvé pendant la refonte visuelle (travail sur la coquille et le focus), puis reproduit sur l’interface d’avant refonte avec un script Playwright : l’adresse changeait et un marqueur posé dans le document disparaissait.

## Cause racine
Avec `<base href="/">`, l’ancre `href="#contenu"` est résolue par rapport à la base : le navigateur ouvre `/#contenu`, une autre adresse que `/kb`, donc charge un nouveau document. La racine redirige ensuite vers `/tickets`.

## Solution
Dans `web/src/app/app.ts`, `skipToContent(event)` annule la navigation (`preventDefault`) et donne le focus à `main#contenu` (`tabindex="-1"`).

## Pour l’éviter
Test dans `web/src/app/app-drawer.spec.ts` : le lien déplace le focus sans suivre son adresse. Dans une application avec `<base href>`, une ancre interne doit être gérée par le code.
