# 035 — Un fond d’entreprise sombre était éclairci sans le dire, et les avertissements décrivaient une autre couleur
Date : 2026-12-02 · Phase : 5 · Composant : Web · Lien : branche `fix/p5-redesign-followups`

## Symptôme
Avec le fond `#101418` et l’accent `#FFD54F`, aucun avertissement n’apparaissait alors que le contraste affiché était de 1,08:1. Plusieurs fonds sombres donnaient le même gris.

## Contexte
Trouvé au second audit de la refonte visuelle.

## Cause racine
La refonte éclaircit les fonds de clarté OKLab inférieure à 0,86 (`--tint-ground`) pour garder le texte lisible, mais l’API et le front calculaient leurs avertissements sur la couleur choisie.

## Solution
Décision : le mode sombre est hors MVP. L’API refuse (422, champ `colorSurface`) une surface de clarté OKLab inférieure à 0,86, le formulaire d’administration la refuse avant l’envoi avec le même message, l’aperçu ne montre jamais une couleur refusée, et l’avertissement sur le texte principal est supprimé. SPEC §10 amendée. Les thèmes sombres déjà enregistrés ne sont pas migrés : ils restent éclaircis, sans avertissement de ratio.

## Pour l’éviter
Tests unitaires (API et front) aux deux côtés du seuil, test d’API (422, rien d’enregistré) et test E2E (message affiché, aucune requête envoyée).
