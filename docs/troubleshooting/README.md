# Journal de troubleshooting

Problèmes réels rencontrés pendant le développement, avec cause et solution (modèle : SPEC section 12).

| N° | Titre | Composant |
| --- | --- | --- |
| [001](001-rabbitmq-erlang-cookie-eacces.md) | RabbitMQ s'arrête au démarrage (`.erlang.cookie: eacces`) | Docker |
| [002](002-tailwind-theme-vars-inlined.md) | Les teintes dérivées du thème ne suivent pas le thème d'entreprise (Tailwind v4) | Web |
| [003](003-migrate-on-startup-breaks-health-tests.md) | Les tests de santé échouent après l'ajout des migrations au démarrage | API |
| [004](004-fielderror-onpush-not-refreshing.md) | Les messages de validation des formulaires ne s'affichent pas (OnPush) | Web |
| [005](005-ef-priority-sort-not-translatable.md) | Le tri des tickets par priorité répond 500 (expression LINQ non traduisible) | API |
| [006](006-postgres-microsecond-precision.md) | Un horodatage renvoyé diffère de celui relu en base (précision) | API |
| [007](007-ef-insert-order-same-table.md) | L'ordre des événements créés dans une même opération n'est pas celui de l'ajout | API |
| [008](008-json-converter-skip-partial.md) | Un identifiant mal formé dans un PATCH répond 500 (`Utf8JsonReader.Skip`) | API |
| [009](009-pagination-int-overflow.md) | `GET /tickets?page=2147483647` répond 500 (débordement d'offset) | API |
| [010](010-replay-dlq-infinite-loop.md) | `replay-dlq` boucle sans fin sur un message qui échoue toujours | Worker |
| [011](011-testcontainers-rabbitmq-management.md) | Testcontainers RabbitMQ : l'API de management est inutilisable par défaut | Tests |
| [012](012-topology-declared-late.md) | Erreur `404 no exchange 'desk.dlx'` juste après le démarrage de l'hôte | Worker |
| [013](013-unroutable-event-marked-sent.md) | Un événement non routable était marqué comme envoyé | Worker |
| [014](014-consumers-dead-after-connection-loss.md) | Les consommateurs restaient morts après une coupure de connexion | Worker |
| [015](015-outbox-invalid-row-blocks-dispatcher.md) | Une ligne d'outbox invalide bloquait le dispatcher | Worker |
| [016](016-ef-migrations-tooling-worktree.md) | `dotnet ef` échoue dans un worktree et formate mal les migrations | Outillage |
| [017](017-signalr-websocket-401-dotnet-client.md) | WebSocket du hub refusé en 401 alors que la négociation passait (tests) | Tests |
| [018](018-hub-token-in-nginx-access-log.md) | Le jeton du hub SignalR apparaissait dans les journaux nginx | Docker |
| [019](019-theme-preview-derived-tints.md) | L'aperçu du thème ne changeait pas de teinte | Frontend |
| [020](020-angular-ngmodel-tests-ignored-input.md) | Les tests de recherche ne déclenchaient aucun appel API | Frontend |
| [021](021-hex-in-comment-fails-no-hardcoded-hex.md) | Un hex dans un commentaire faisait échouer le test anti-hex | Frontend |
| [022](022-regex-dollar-accepts-trailing-newline.md) | Une couleur `#123456\n` était acceptée par la validation du thème | API |
| [023](023-nul-character-500.md) | Un caractère NUL dans une requête provoquait un 500 | API |
| [024](024-sla-concurrent-put-deadlock.md) | Des `PUT /sla-policies` simultanés provoquaient un deadlock | API |
| [025](025-empty-body-500.md) | Un corps vide, `null` ou d'un mauvais type répondait 500 | API |
| [026](026-sr-only-in-scroll-table-page-overflow.md) | Défilement horizontal de la page sur mobile (`sr-only` dans un tableau défilant) | Web |
| [027](027-oauth-redirect-uri-missing-port.md) | L'URI de redirection OAuth envoyée au fournisseur perdait le port 8080 | Docker |
| [028](028-skip-link-reloads-page.md) | Le lien « Aller au contenu » rechargeait la page et changeait d’écran | Web |
| [029](029-drawer-focus-reduced-motion.md) | Menu mobile : le focus restait sur le bouton quand les animations sont réduites | Web |
| [030](030-tenant-theme-unreadable-text.md) | Texte illisible avec certains thèmes d’entreprise | Web |
| [031](031-focus-hidden-under-sticky-bar.md) | Le focus clavier passait sous la barre supérieure sur mobile | Web |
| [032](032-menu-button-offscreen-large-text.md) | Avec un grand texte sur écran étroit, le bouton « Menu » sortait de l’écran | Web |
| [033](033-long-unbroken-names-clipped.md) | Un nom très long sans espace était coupé et inaccessible | Web |
| [034](034-page-jumps-when-focus-enters-sticky-bar.md) | La page remontait quand le focus arrivait dans la barre supérieure (mobile) | Web |
| [035](035-dark-surface-misleading-warnings.md) | Un fond d’entreprise sombre était éclairci sans le dire, et les avertissements décrivaient une autre couleur | Web |
