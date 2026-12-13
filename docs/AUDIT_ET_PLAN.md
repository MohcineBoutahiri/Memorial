# Audit et plan d’intervention — 13 décembre 2026

## État initial préservé

- Répertoire : `traces-de-la-memoire`, branche `ameliorations/auth-front`.
- `main` et les deux branches distantes étaient à `0cf4907`.
- Authentification Better Auth / SQLite et intégration visite non commitées : préservées dans `010413a` et `sauvegarde/auth-local-20261213`.
- Aucun écrasement des modifications locales. Aucun force push.

## Architecture constatée

Vue 3 / Vite / Pinia, routes à fragment, scène Three.js persistante et plan Leaflet de repli. Cinq étapes 101–105, carnet local. API Express utilisant le même JSON et Better Auth local. Pas d’intégration Supabase dans le code initial, pas de configuration Vercel locale. GitHub Pages déjà désactivé sur push.

## Ressources distantes inspectées avant modifications

Supabase `tknqwqrweynpzmifgyzd` : trois migrations Memorial, tables utilisateurs/sessions personnalisées, enquêtes/étapes/médias, notes/progression et bucket privé `memorial-medias`. Une enquête et une étape `TEST` en brouillon, un utilisateur administrateur historique, zéro compte Supabase Auth. Les anciennes tables n’avaient aucune policy publique de lecture et donnaient néanmoins des privilèges TRUNCATE (non couverts par RLS) aux rôles API.

Vercel : pas de projet Memorial. `fort-romainville-demo` et tous les autres projets restent inchangés. Nouveau projet dédié : `memorial`, domaine `memorial-indol.vercel.app`.

## Décisions et lots

1. Préserver le code local et le backend historique pour rollback.
2. Compléter les tables existantes, ajouter profils Auth, lieux, questions/réponses, archives, QR, progression privée et RLS.
3. Importer les cinq étapes pilotes sans modifier le brouillon TEST. Autorisation de publication publique des tirages confirmée par l’utilisateur le 13 décembre ; légendes non vérifiées toujours signalées. Photos Commons sans crédits vérifiés exclues du jeu de données publié.
4. Réutiliser les écrans de connexion/profil/menu en remplaçant le service par Supabase Auth. Callback PKCE traité avant Vue Router pour ne pas confondre code OAuth et fragment de navigation.
5. Rétablir la visite publique, ajouter synchronisation optionnelle et conservation des conflits de notes.
6. Administration responsive : vraies listes, statistiques, formulaires, questions, médias privés et QR exportables.
7. Tests publics puis Preview. Production seulement après vérification complète des accès, migrations, Google et confirmation e-mail.

## État des accès

Les migrations `supabase_auth_editorial` et `pilote_five_steps` ont été appliquées avec succès. Le connecteur MCP a ensuite perdu sa session OAuth. `editorial_operations` est versionnée mais attend l’accès rétabli. Aucun succès d’application n’est présumé.

L’API publique confirme : e-mail actif, confirmation obligatoire, Google désactivé. Les paramètres privés SMTP et les redirections ne sont pas inspectables avec la clé publiable. Les actions manuelles indispensables seront indiquées dans le rapport.
## Mise à jour — authentification finalisée en local

Le connecteur Supabase est rétabli. `editorial_operations`, `auth_permissions_hardening` et `progress_merge_fix` ont été appliquées et vérifiées. Les noms des fichiers locaux correspondent aux versions distantes. Le contrôle direct des droits a confirmé les refus anonymes, visiteurs et inter-comptes, ainsi que la révocation des opérations administrateur après déconnexion.

Douze tests navigateur de connexion, session, profil, QR, carnet synchronisé, administration, menu clavier et identifiants invalides passent sur ordinateur et mobile. Les fixtures Auth sont des comptes techniques dédiés, avec mots de passe aléatoires dans `.env.test` ignoré par Git. Leur confirmation artificielle ne valide pas la réception d’un e-mail. Google reste désactivé côté fournisseur ; les essais Google et de messagerie réelle restent à effectuer après configuration.

## État de livraison distante

Neuf migrations sont appliquées, dont `storage_path_guard` (`20261213174047`). La création du Preview et la publication initiale ont utilisé le commit `50df21f`. L’intégration Git avait automatiquement traité ce premier push comme une production ; cet événement est documenté et n’est pas présenté comme une validation préalable. Les publications Git automatiques sont maintenant désactivées dans `vercel.json`, et l’affectation automatique des domaines est désactivée sur le projet.

Le commit `1194e9a` contient la correction Storage, les tests de confidentialité et la séparation des tests Node / Playwright. Un nouveau Preview dédié a été construit depuis ce commit. Les données existantes et l’ancien brouillon TEST restent conservés ; les contenus techniques de test sont identifiés E2E et retirés de la publication.
