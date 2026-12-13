# Rapport de livraison Memorial

État du 13 décembre 2026. Branche : `ameliorations/auth-front`. Dépôt : https://github.com/MohcineBoutahiri/Memorial.

La visite publique est déployée et fonctionne sans compte Vercel ni compte Memorial. La connexion e-mail avec compte confirmé, le profil, les permissions administrateur et le carnet synchronisé ont été vérifiés. La récupération réelle a réussi depuis le front local, puis le compte récupéré s’est connecté en production. **Google réel, la récupération entièrement initiée en production et l’installation distante des modèles français restent à terminer.** Le projet n’est donc pas déclaré intégralement validé sur ces points.

## Adresses publiques

| Écran | URL |
|---|---|
| Accueil / scène 3D | https://memorial-indol.vercel.app |
| Connexion | https://memorial-indol.vercel.app/#/connexion |
| Profil | https://memorial-indol.vercel.app/#/profil |
| Administration protégée | https://memorial-indol.vercel.app/#/admin |
| Téléchargements et impression QR | https://memorial-indol.vercel.app/qr-codes/index.html |
| Planche PDF A4 | https://memorial-indol.vercel.app/qr-codes/planche-memorial.pdf |

| QR | Étape | URL |
|---|---|---|
| 101 | L’indice | https://memorial-indol.vercel.app/#/e/101 |
| 102 | Avant l’arrestation | https://memorial-indol.vercel.app/#/e/102 |
| 103 | L’engagement | https://memorial-indol.vercel.app/#/e/103 |
| 104 | Le Fort | https://memorial-indol.vercel.app/#/e/104 |
| 105 | Départ et liens | https://memorial-indol.vercel.app/#/e/105 |

Les étapes restent soumises à la progression. Un QR ultérieur ne permet pas de sauter l’étape précédente. Les essais de chaque destination ont préparé uniquement le carnet local technique pour satisfaire ces règles.

## Hébergement et code livré

Projet Vercel exclusivement utilisé : `memorial` (`prj_tyJ8Nutx7wuErNGHtUF7kE9wz06h`), équipe `team_BT3zcusDkY7LokO4GQ9lQrUS`. `fort-romainville-demo` et les autres projets n’ont pas été modifiés.

Vite, `npm ci`, `npm run build`, sortie `dist`, Node 24. Supabase héberge Auth, PostgreSQL, les règles RLS/RPC et le bucket privé `memorial-medias`. Le serveur Express historique est conservé dans Git pour restauration et n’est pas utilisé en production. Aucune requête localhost n’a été observée sur les pages distantes contrôlées.

Variables Vercel : `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_PUBLIC_SITE_URL`. Il s’agit des seules valeurs publiques nécessaires ; aucune clé privilégiée n’est placée dans le front.

Dernier changement du front applicatif : `1194e9a79a08faab3a5161992f7af4400254e2e1`. La reprise `79632c38f757e326a9a69f973097a7e47200af55` ajoute les modèles, leur configuration préparée et les outils de vérification ; elle conserve les mêmes fonctionnalités et URL publiques. Pour connaître le commit contenant ce rapport : `git log -1 --format=%H -- RAPPORT_FINAL_MEMORIAL.md`.

Preview courant : https://memorial-kfoqrwm6x-mohcineboutahiris-projects.vercel.app — `dpl_6foZdVjxL7Zippkn6oQNehZa1qF9`, construit depuis `79632c3`, READY.

Production courante : https://memorial-indol.vercel.app — `dpl_CRNKBZUgbkDvoQuWVZedpfiTdxYq`, construit depuis `79632c3`, READY. Adresse immuable : https://memorial-aakg43r6f-mohcineboutahiris-projects.vercel.app. Affectation explicite du domaine vérifiée via l’API Vercel après les contrôles ci-dessous. Les scripts d’entrée publiés sont identiques à ceux de la version précédente.

Production vérifiée avant cette reprise : `dpl_DNJ1N6CwZmYSr4SdjzMAnPkXToVc`, READY, même commit `1194e9a`, avec le domaine `memorial-indol.vercel.app` affecté explicitement. Adresse immuable : https://memorial-hbw13r38b-mohcineboutahiris-projects.vercel.app.

La première intégration Git a automatiquement publié `50df21f` comme production avant la fin des contrôles du Preview. Cet ordre n’a pas été présenté comme une validation préalable. Les publications Git automatiques sont maintenant désactivées par `git.deploymentEnabled=false` ; l’affectation automatique des domaines a aussi été désactivée sur le projet. Les mises en ligne suivantes sont explicites, après contrôles du Preview et de la cible.

## Résultats réellement observés

| Vérification | Résultat |
|---|---|
| Campagne locale après correction du callback | 36 tests Playwright réussis ; 12 scénarios explicitement ignorés |
| Build local TypeScript / Vite | Réussi ; avertissement du module Three.js chargé à la demande (~648 ko avant compression) |
| Builds Vercel | READY sur les déploiements indiqués |
| Campagnes distantes de la livraison précédente | 48 succès sur le Preview, puis 24 succès sur le sous-ensemble production ; avec les 2 tests Node, cela représente 74 exécutions réussies, et non 74 tests distincts |
| Permissions API et sessions | Test Node réussi : anonymes, visiteurs, accès inter-comptes, auto-promotion, écritures éditoriales non autorisées, jeton invalide et ancien jeton administrateur refusés |
| Storage | Test Node réussi : import admin, brouillon privé refusé au visiteur et à l’anonyme, image synthétique publiée accessible, nouveaux liens refusés après retrait |
| Compte réellement confirmé par e-mail | Connexion en production, profil automatique, retour QR 101, actualisation de session et déconnexion réussis |
| Médias historiques distants | Une image réellement décodée dans le navigateur : 1400 × 1003 ; consultation des archives contrôlée dans le parcours |
| Console publique | Aucune erreur JavaScript bloquante observée sur les parcours contrôlés et la capture publique |
| Dépendances de production | `npm audit --omit=dev --audit-level=high` : zéro vulnérabilité signalée |
| Secrets | Aucun secret local ni mot de passe de fixture détecté dans les fichiers publiables et le JavaScript `dist` ; seul `.env.example` est versionné |

Les tests navigateur couvrent ordinateur et mobile Chromium émulé : accès public, WebGL et repli 2D, cinq étapes, cartes, notes et progression, enquête absente et QR inconnu, chargement réseau en échec, session et profil, refus de l’administration, création/publication/retrait d’une enquête synthétique, clavier, QR après connexion, callbacks invalides/annulés, redirections externes refusées, téléchargements et impression.

Des essais ont été interrompus par une absence de serveur local, puis par des conflits de traces lors de deux campagnes simultanées et par `ERR_INTERNET_DISCONNECTED`. Ces échecs d’environnement ont été distingués des anomalies de l’application. Les campagnes finales sont exécutées seules. Les fichiers Node `.test.mjs` sont séparés des scénarios Playwright `.spec.ts`.

Les 12 scénarios ignorés dans la suite publique ne sont pas comptés comme réussis. Certaines vérifications correspondantes ont ensuite été réalisées séparément, notamment réception réelle des e-mails, compte confirmé, synchronisation et Storage. Aucun test Google réussi n’est simulé.

## E-mails et Google

La boîte Gmail connectée a reçu de vrais messages Supabase : « Confirm your email address » et « Reset your password ». Le vrai lien de confirmation a été accepté, et le compte correspondant a ensuite passé les contrôles de connexion/profil/session en production. Un vrai lien de récupération déjà utilisé est refusé avec un message lisible.

Le premier essai de récupération a révélé que Vue Router lisait le fragment avant sa reconstruction après le callback. `main.ts` importe désormais le routeur après `initializeAuth()`. Les callbacks négatifs et la conservation du QR sont vérifiés après correction.

La première nouvelle demande de récupération avait été refusée par le service d’envoi intégré avec 429. Un nouvel essai a ensuite abouti : voir la preuve ci-dessous. Aucun SMTP personnalisé n’était actif lors de l’inspection.

Google reste désactivé dans les paramètres publics Supabase. L’accès disponible ne permet pas d’inspecter ou de modifier le client Google Cloud. Aucun consentement Google réel n’a été effectué. Les secrets OAuth existants n’ont été ni remplacés ni divulgués.

Les cinq modèles français sont préparés dans `supabase/templates/` : confirmation, récupération, invitation, changement d’adresse et lien magique. Ils utilisent `{{ .ConfirmationURL }}` et ne sont **pas encore installés dans Supabase**. Les trois derniers modèles n’activent pas de nouvelles fonctionnalités dans l’interface. Le MCP disponible expose la base de données ; l’accès de gestion Auth nécessaire à leur installation n’est pas disponible.

### Reprise du 13 décembre : preuves et blocages externes

- **Récupération réelle réussie** : le message reçu à 18:23:26 UTC a servi à ouvrir le front local `localhost:5176`, définir un nouveau mot de passe et le sauvegarder chez Supabase. L’ancien mot de passe est refusé. Nouvelle connexion, profil, session après actualisation et déconnexion réussis. Le même lien réutilisé est refusé en français. Seul le compte dédié portant les métadonnées « Messagerie Memorial » et le rôle visiteur a été modifié. Aucun mot de passe administrateur n’a été changé.
- **Production avec ce compte récupéré** : nouvelle connexion par le mot de passe modifié, retour QR 101, profil, actualisation et déconnexion réussis. Un essai complet initié ensuite en production reçoit HTTP 429 sur `/auth/v1/recover` ; il n’est pas déclaré réussi. Les premiers essais du script ont aussi nécessité d’attendre explicitement le nouvel écran avant de remplir son formulaire. Le quota n’a pas été contourné.
- Le refus d’un lien réellement réutilisé est prouvé. L’expiration seule d’un lien neuf après son délai complet n’a pas été observée ; les callbacks invalides/annulés sont des tests automatisés distincts. Aucune réussite Google n’est comptabilisée.
- Nouvelle exécution entre 18 h 16 et 18 h 22 UTC : 48 succès Playwright sur le Preview précédent `1194e9a` (12 scénarios ignorés), 24 succès sur le véritable domaine de production et 2 succès Node de permissions/Storage. Les 74 exécutions précédentes ont donc été relancées. Un test supplémentaire vérifie les cinq modèles sur trois largeurs. Build local réussi. Aucun secret ni mot de passe de fixture détecté dans les fichiers publiables et `dist` ; un chemin de base locale, initialement signalé par une recherche trop large, a été écarté car ce n’est pas un secret.
- Sur le **nouveau** Preview `79632c3` : 45 succès, 3 échecs de délais et 12 scénarios ignorés lors de la campagne initiale. Un échec indique explicitement `net::ERR_TIMED_OUT` ; les deux autres sont des attentes d’interface dépassées. Les 3 tests échoués ont été rejoués seuls et passent, sans modification du front. Le nouveau déploiement de production immuable a ensuite passé ses 24 contrôles avant affectation du domaine. Ces reprises sont consignées, sans les présenter comme une campagne initiale sans échec.
- Après affectation au nouveau déploiement : 12 contrôles réussis sur le domaine final, couvrant QR 101 à 105 et en-têtes sur ordinateur et mobile émulé. Aucune URL QR n’a changé.
- CLI Supabase 3.6.0 : `config validate` réussit sans avertissement. `config diff --remote=tknqwqrweynpzmifgyzd` renvoie `Access denied ... permission to view its configuration`. Il faut un compte autorisé sur ce projet ; aucune application distante n’a été tentée après ce refus.
- Les en-têtes du message de confirmation réellement reçu indiquent SPF **pass**, DKIM **pass**, DMARC **pass**. Expéditeur observé : `Supabase Auth <noreply@mail.app.supabase.io>`. Le SMTP personnalisé est désactivé ; aucun identifiant ni DNS n’a été modifié. Le nom demandé « Les Traces de la Mémoire » n’est donc pas encore celui des messages reçus.
- Le service d’envoi intégré est limité par défaut à deux messages par heure pour ces opérations. Le refus 429 a été observé ; la réception de deux messages prouve leur délivrabilité vers la boîte de test, pas une capacité d’envoi à tous les visiteurs. Référence : https://supabase.com/docs/guides/auth/rate-limits.
- Les modèles respectent la palette demandée, avec tables de présentation, styles essentiels en ligne et adaptation mobile. Test navigateur local réussi pour les cinq modèles en 320, 390 et 1 024 pixels : aucun débordement, liens de sécurité visibles et variables nécessaires conservées. Outlook et les applications mobiles natives n’ont pas été testés. Référence des variables : https://supabase.com/docs/guides/auth/auth-email-templates.
- `supabase/config.toml` prépare une configuration Auth partielle, sans section SMTP ni secrets OAuth. Avant toute application, lire le diff distant et conserver les éventuelles redirections existantes. Une installation des HTML locaux n’est pas une installation distante.
- Le navigateur Opera refuse Google Cloud avec `url_blocked` (site sensible). Cette protection n’a pas été contournée. L’ouverture et le consentement Google restent une intervention humaine.
- Le script `scripts/test-mail-flow.mjs` protège le compte dédié (métadonnées et rôle visiteur), attend un vrai message, contrôle son origine et le compte connecté, vérifie le refus de l’ancien mot de passe, puis la connexion et la session avec le nouveau. Ses diagnostics limitent les erreurs à l’étape et au statut HTTP ; ils ne journalisent ni liens privés ni mots de passe. La preuve réelle ci-dessus est distincte des seuls fichiers de test.

Pour débloquer la gestion Auth : exécuter `npx supabase login` dans un terminal personnel, sans transmettre le jeton, puis relancer `npx supabase config diff --remote=tknqwqrweynpzmifgyzd`. Après examen du diff limité aux réglages attendus : `npx supabase config push --remote=tknqwqrweynpzmifgyzd --yes`.

Pour Google : ouvrir https://console.cloud.google.com/auth/clients, sélectionner le client Web Memorial, ajouter l’origine `https://memorial-indol.vercel.app` et le callback `https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback`. Vérifier l’audience et les utilisateurs de test de l’écran de consentement. Dans https://supabase.com/dashboard/project/tknqwqrweynpzmifgyzd/auth/providers, activer Google avec les identifiants du même client sans les copier dans Git ou la conversation. Reprendre ensuite un vrai test depuis la production, y compris le retour QR, le profil visiteur, la session et la déconnexion.

## Migrations et sécurité

Neuf migrations appliquées :

- `20261212033644 initial_memorial`
- `20261212043509 administration_memorial_002`
- `20261212043513 storage_memorial_003`
- `20261213025337 supabase_auth_editorial`
- `20261213025408 pilote_five_steps`
- `20261213031753 editorial_operations`
- `20261213032025 auth_permissions_hardening`
- `20261213032140 progress_merge_fix`
- `20261213174047 storage_path_guard`

Les six compléments de cette livraison sont versionnés avec les mêmes identifiants. Les trois migrations initiales existaient déjà sur le projet distant : les fichiers locaux constituent un complément à ce projet, pas une reconstruction complète d’une base vide.

Le rôle par défaut est visiteur, même si les métadonnées d’inscription proposent `role=admin` ou `isAdmin=true` (vérification transactionnelle annulée). Seuls prénom et nom sont modifiables par le propriétaire du profil. Les opérations éditoriales vérifient le rôle courant et une session serveur active. Le modèle actuel comporte visiteur et administrateur, pas encore deux rôles éditeur/validateur.

L’ancienne policy restrictive Storage bloquait les imports administrateur. Elle a été remplacée atomiquement par un garde-fou des chemins `memorial/` dans le seul bucket Memorial ; les policies permissives de rôle et de publication restent requises. Les autres buckets conservent le même garde-fou. Un lien signé déjà émis peut rester utilisable jusqu’à son expiration (60 secondes).

L’audit Supabase conserve deux avertissements : protection contre les mots de passe compromis désactivée et fonction `admin_set_role` exécutable par les comptes authentifiés. Cette dernière utilisation est intentionnelle et protégée par contrôle du rôle et de la session ; le refus visiteur et anonyme a été testé. Les sept anciennes tables sans policy sont conservées et fermées à l’API publique.

Les fixtures techniques et contenus E2E restent identifiés et en brouillon. Aucune donnée historique, branche ou compte existant n’a été supprimé. Aucun push forcé. `main` reste à `0cf4907`.

## Exports QR et droits de diffusion

`public/qr-codes/` contient `101` à `105` en PNG 1200 px et SVG, `manifest.json`, `index.html`, `print.js` et `planche-memorial.pdf`. Les cinq PNG ont été décodés automatiquement et comparés à leurs véritables URL de production. Les cinq destinations ont été ouvertes sur le domaine public, sur ordinateur et mobile émulé. Les fonctions de téléchargement et d’impression ont été testées.

Le PDF A4 compte une page ; il a été rendu en image et inspecté visuellement. Les scans physiques Android/iPhone ne sont pas déclarés effectués. Protocole et fiche de preuve : `docs/PROTOCOLE_SCAN_QR.md`.

L’utilisateur a confirmé l’autorisation de diffusion publique des tirages du Mémorial. Les légendes non vérifiées restent signalées « à valider ». Les photos Commons sans crédits vérifiés ne sont pas incluses dans le parcours Supabase publié.

## Interventions humaines restantes

Manipulations précises : `docs/CONFIGURATION_AUTH_A_TERMINER.md`.

1. Authentifier la CLI avec `npx supabase login` dans votre terminal, sans transmettre le jeton dans le chat, ou appliquer les réglages dans le tableau de bord.
2. Définir le Site URL de production et autoriser ses callbacks, les origines locales et l’origine exacte du Preview. Lors de l’inspection, le Site URL était encore `http://localhost:3000` et la liste de redirections était vide.
3. Configurer le client Google Web existant, le fournisseur Supabase et l’URI `https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback`, puis tester un vrai consentement et son annulation.
4. Configurer le SMTP, appliquer les modèles français et reprendre la récupération réelle de bout en bout. Le service intégré ne suffit pas à valider les inscriptions de tous les visiteurs.
5. Activer la protection contre les mots de passe compromis si l’offre du projet le permet.
6. Créer/confirmer le compte humain administrateur et attribuer son rôle après vérification de l’identité. Ne pas utiliser les comptes techniques comme comptes humains.
7. Scanner la planche sur un vrai Android et un vrai iPhone et remplir la fiche de preuve.

## Retour arrière

- Code : le commit de restauration `010413a` et la branche locale `sauvegarde/auth-local-20261213` conservent l’authentification locale antérieure. Préférer un nouveau correctif ou `git revert` sur la branche, jamais un push forcé.
- Vercel : dans le seul projet `memorial`, réaffecter le domaine à un déploiement READY connu après contrôle du commit. Repli immédiat de cette livraison : `dpl_DNJ1N6CwZmYSr4SdjzMAnPkXToVc` (`1194e9a`). Le déploiement initial `dpl_CwKEM8dQcbdF2n2qLHjqtAq4yfVM` (`50df21f`) est également conservé. Pour un incident sensible, suspendre uniquement ce projet le temps du diagnostic.
- Supabase : ne pas annuler les migrations en supprimant des tables. Appliquer une migration corrective additive ; conserver sauvegardes et données. Pour retirer temporairement un média, passer son enquête ou sa fiche en brouillon ; attendre l’expiration des liens signés déjà émis.
- Les déploiements Git automatiques restent désactivés ; un retour arrière du front ne doit pas les réactiver implicitement. Aucun autre projet Vercel ne doit être modifié.
