# Design — DeskFlow

Système de design verrouillé de l'interface. Toute évolution d'écran lit ce fichier d'abord ; si un écran a besoin d'autre chose, on amende ce fichier, on ne déroge pas localement.

Établi avec le skill Hallmark (`redesign`, parcours multi-pages). Choix validés par le porteur du projet le 2026-11-30 : direction « Cobalt technique », barre latérale, palette du SPEC §10 conservée.

## Genre

`modern-minimal` : outil de support précis, calme et dense. Pas de page marketing.

## Ce qui ne change pas

- Routes, rôles, logique, appels API, contenu des écrans et libellés français.
- Rôles et noms accessibles utilisés par les tests (unitaires et Playwright). Un test ne s'adapte que pour un changement de structure, jamais pour être affaibli.
- Les trois couleurs par entreprise (`--color-primary`, `--color-surface`, `--color-accent`) et le calcul de `--on-primary` / `--on-accent` (`ThemeService`).
- États de chargement, vide et erreur de chaque liste ; clavier, labels, focus visible, contraste d'au moins 4,5:1 pour tout texte (SPEC §10).
- Aucun nouvel écran ni nouvelle fonctionnalité. En particulier : pas de palette de commandes ⌘K, pas de mode sombre.

## Écarts volontaires par rapport au thème Cobalt

| Cobalt | DeskFlow | Raison |
| --- | --- | --- |
| Accent bleu électrique | Couleur d'accent de l'entreprise (rouge ambré par défaut) | SPEC §10 |
| Couleurs en OKLCH | Cinq couleurs sources en hex dans `tokens.css`, dérivées par `color-mix(in oklab, …)` | Les thèmes d'entreprise sont en `#RRGGBB` |
| Barre de navigation en haut, ⌘K | Barre latérale | Choix validé ; ⌘K serait une fonctionnalité |
| Héros « code », apparitions au défilement | Aucun, sauf le panneau de la page de connexion | Écrans applicatifs |

## Couleurs

- Source unique des hex : `web/src/styles/tokens.css`. Aucun hex ailleurs (test `no-hardcoded-hex`).
- Le contenu repose sur un fond lisible dérivé (`--tint-ground`) : la couleur de fond de l’entreprise telle quelle à partir d’une clarté OKLab de 0,86, sinon éclaircie à 0,86, sa chroma diminuant avec sa clarté jusqu’à disparaître à 0,76 et en dessous. Le texte atténué est dérivé de ce fond (`#5B6B79` par défaut) avec la syntaxe de couleur relative ; sans elle, le fond est très pâle (6 % de la couleur choisie).
- Une surface de clarté OKLab inférieure à 0,86 est refusée (API 422 et formulaire d’administration) : seuls d’anciens thèmes sombres déjà enregistrés sont encore éclaircis.
- Toute teinte nouvelle est un jeton nommé de `tokens.css`, dérivé des cinq sources, et re-déclaré dans la portée `.theme-scope` pour que l'aperçu du thème le suive. Pas de valeur de couleur improvisée dans un composant.
- Dosage (SPEC §10) : environ 60 % de surface, 30 % de couleur principale (barre latérale, sélections, badges), 10 % d'accent au plus.
- Accent : le bouton principal (un seul par écran), la priorité Urgente et les alertes SLA. Jamais en grande surface, jamais pour l'élément de navigation actif.
- Texte sur la barre latérale : `--on-primary` à pleine opacité uniquement (le texte atténué n'y atteint pas 4,5:1).

## Typographie

Polices auto-hébergées (paquets `@fontsource-variable/*`, licence OFL) : aucune requête vers un service tiers.

| Rôle | Police | Usage |
| --- | --- | --- |
| `--font-display` | Space Grotesk, 500/600, interlettrage `-0.02em` | Marque, titres de page et de section |
| `--font-sans` | Inter, 400/500/600 | Texte, formulaires, boutons |
| `--font-mono` | JetBrains Mono, 400/500 | Numéros de ticket, dates, compteurs, petites étiquettes en capitales (`0.06em`) |

Échelle : titre de page 1,5 rem ; titre de section 1,0625 rem ; texte 0,875 à 0,9375 rem ; aides, filtres et données en mono 0,8125 rem ; métadonnées 0,75 rem (jamais en dessous). Au toucher (`pointer: coarse`), champs et listes à 16 px. Chiffres tabulaires dans les tableaux. Aucun titre en italique.

## Forme

- Échelle d'espacement de 4 pt (celle de Tailwind).
- Rayons : 6 px pour les boutons, champs et badges ; 10 px pour les panneaux.
- Filets de 1 px pour structurer. Pas de cartes empilées avec fond et bordure quand un filet suffit. Pas d'ombre, sauf `0 1px 2px` sur ce qui flotte (menu des notifications, tiroir mobile, listes déroulantes superposées).
- Ni dégradé décoratif, ni flou, ni motif de fond (la pastille « Résolu », à moitié pleine, est dessinée avec `linear-gradient`).
- Icônes : SVG en ligne, `currentColor`, sans bibliothèque. Jamais seules sans nom accessible.

## Mise en page

Plan de travail (macrostructure `Workbench`, adaptée à une application).

- **À partir de 1024 px** : barre latérale fixe de 15 rem sur fond couleur principale. En haut la marque, puis la navigation ; en bas le nom, le rôle, l'entreprise, les notifications et la déconnexion. L'élément actif : fond clair, contour `--color-ink`, graisse 600, texte `--color-ink`, `aria-current="page"`.
- **En dessous** : barre supérieure compacte et fixe (marque, notifications, bouton de menu ; marge de défilement pour garder le focus visible ; avec un très grand texte, la marque est masquée visuellement) et tiroir de navigation. Bouton avec `aria-expanded` et `aria-controls` ; Échap et la navigation le ferment ; le focus est géré.
- Chaque contrôle n'existe qu'**une fois** dans le DOM (pas de double rendu mobile et bureau).
- Contenu fluide, 80 rem au plus, marges 16 px (mobile) à 32 px.
- Bandeau « Mode démo, données fictives » : bande fine en tête de la zone de contenu.
- Lien « Aller au contenu » conservé.
- Sans session (connexion, retour d'authentification, erreurs) : pas de barre latérale.

### Écrans

| Écran | Composition |
| --- | --- |
| Liste des tickets | En-tête (titre, compteur, bouton principal) ; filtres tous visibles en une barre compacte avec labels ; tableau à filets, numéro et dates en mono, catégorie sous le titre |
| Détail d'un ticket | Deux colonnes : description, échanges, réponse à gauche ; traitement, informations et historique dans une colonne de 20 rem à droite. L'ordre visuel suit l'ordre du DOM et du clavier ; une colonne sur mobile |
| Nouveau ticket | Formulaire à gauche, suggestions d'articles à droite ; une colonne sur mobile |
| Base de connaissances | Liste à filets avec recherche ; lecture en colonne de 68 caractères avec métadonnées à droite (placées en premier dans le DOM, seule exception à la règle d’ordre) ; édition en formulaire large |
| Administration | Onglets soulignés, tableaux à filets ; l'aperçu du thème reproduit la nouvelle mise en page (barre latérale, mini liste, bouton) |
| Plateforme | Même vocabulaire que l'administration |
| Connexion | Deux panneaux à partir de 1024 px : le formulaire à gauche ; à droite un panneau couleur `--color-ink` qui montre le vrai parcours d'un ticket (`POST /api/v1/tickets`, `ticket.created`, accusé de réception par e-mail) en mono. Aucun chiffre, témoignage ni faux écran de terminal |
| 403 et 404 | Alignés à gauche, code en mono, un lien de retour |

## Composants

- **Boutons** : principal (accent, plein) ; secondaire (filet, fond clair) ; tertiaire (lien souligné). Libellé sur une seule ligne. Hauteur 44 px au toucher, 40 px à partir de 1024 px.
- **Champs** : filet, 6 px, label visible au-dessus, message d'erreur sous le champ.
- **Badges** : 6 px ; statut avec pastille et texte (jamais la couleur seule) ; Urgente en accent.
- **Tableaux** : en-têtes en petites capitales mono, filets entre lignes, survol discret ; défilement horizontal limité au conteneur du tableau (voir troubleshooting 026).
- **États** : par défaut, survol, `:focus-visible`, actif, désactivé, chargement, erreur, succès pour tout élément interactif concerné.

## Mouvement

Transitions de couleur et de bordure de 120 à 150 ms, ouverture du tiroir par `transform` / `opacity`. Aucune apparition au défilement. L'anneau de focus apparaît immédiatement. `prefers-reduced-motion` respecté.

## Responsive

Vérifié à 320, 375, 414, 768, 1024 et 1440 px : aucun défilement horizontal de la page (`overflow-x: clip` sur `html` et `body`), aucun libellé de bouton, d’onglet ou de navigation sur deux lignes (les titres de tickets et d’articles, eux, passent à la ligne), pistes de grille en `minmax(0, 1fr)`.

## Source des jetons

`web/src/styles/tokens.css` (bloc `@theme` Tailwind v4) tient lieu d'export `tokens.css`. Les autres formats d'export Hallmark ne sont pas produits : le projet n'a qu'un consommateur.
