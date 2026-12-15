# Memorial — Documentation finale et passation

État vérifié le **15 décembre 2026**. Ce document réunit les informations du code, du README et des rapports existants ; il ne constitue pas un nouvel audit complet. Les interfaces ont été validées personnellement par le propriétaire.

## 1. Version à récupérer

| Élément | Référence |
| --- | --- |
| Dépôt | [MohcineBoutahiri/Memorial](https://github.com/MohcineBoutahiri/Memorial) |
| Branche de reprise | **`refonte/interface-finale`** |
| Dernier commit avant cette documentation | `cb2eaf45feeaadae35560ad83871762a1dc455ca` |
| Preview fonctionnelle | [Ouvrir la Preview](https://memorial-45dpy4c5u-mohcineboutahiris-projects.vercel.app) |
| Déploiement Preview | `dpl_Ad7A7ATsca3goutppQhufQUCpQNe`, état `READY`, cible Preview |
| Source de cette Preview | `0b490038943e108ca014d7dec1beeeda71b0f721` |
| Production existante | [memorial-indol.vercel.app](https://memorial-indol.vercel.app), distincte de cette livraison |

Après récupération distante, Git local et `origin/refonte/interface-finale` étaient identiques à `cb2eaf4`. La comparaison de la Preview avec ce commit ne montre aucune différence dans `src/`, `scripts/`, `supabase/`, `vercel.json`, `package.json` et `package-lock.json`. Le commit suivant la Preview contient des ajustements de tests et de documentation. Le présent commit ajoute uniquement ce fichier ; il ne crée aucun déploiement.

**Travaux locaux exclus de cette livraison :** six suppressions non indexées (`RAPPORT_FINAL_MEMORIAL.md`, `RAPPORT_INTEGRATION_VISITEUR.md`, `RAPPORT_INTERFACE_FINALE.md`, `RAPPORT_MAQUETTE_VISITEUR.md`, `RAPPORT_REFONTE_ADMIN.md`, `RAPPORT_VALIDATION_FINALE.md`) et deux fichiers non suivis : `supabase/migrations/20261215130000_progress_rpc_write_boundary.sql` et `tests/phase3-progress-security.test.mjs`. Ces changements restent intacts sur le poste du propriétaire. Le correctif SQL et son test ne seront donc **pas récupérés par un clone** de cette branche tant qu'ils ne seront pas livrés séparément.

## 2. Présentation et travaux réalisés

**Memorial — Les Traces de la Mémoire** propose une enquête patrimoniale en cinq étapes dans un plan du Fort. Le visiteur découvre des archives et photographies, recueille des indices, répond aux questions et assemble une fresque finale. L'administration permet de gérer les contenus et de suivre les parcours.

Les travaux ont intégré la maquette visiteur aux données Supabase, ajouté la connexion commune et les destinations QR après connexion, synchronisé le carnet, refondu l'administration et amélioré le responsive. La dernière correction ouvre le dossier dès la confirmation d'arrivée : QR compact, consigne visible, défilement du panneau et caméra conservée sur les cinq étapes. Les choix saisis pendant une synchronisation sont préservés.

## 3. Technologies et architecture

| Couche | Technologies |
| --- | --- |
| Frontend | Vue 3.5, Composition API, TypeScript 5.8, Vue Router 4.5, Pinia 3 |
| Développement/build | Node.js **22.13 minimum**, npm, Vite 7, `vue-tsc` |
| Visuel | Three.js, CSS, Lucide ; Leaflet conservé pour le plan historique |
| Backend actuel | Supabase Auth, PostgreSQL, RPC, RLS, Storage, Edge Functions |
| Hébergement | Vercel, application statique construite dans `dist/` |
| Tests | Node Test Runner, Playwright, axe, décodage QR |
| Héritage | Express et Better Auth dans `server/`, conservés pour restauration |

```mermaid
flowchart TD
  Browser[Navigateur ordinateur ou mobile] --> Vue[Vue et Vue Router]
  Vue --> Visitor[Landing et parcours visiteur]
  Vue --> Admin[Espace administrateur]
  Visitor --> Scene[Three.js et repli 2D]
  Visitor --> Store[Pinia et cache local par compte]
  Store --> API[Services TypeScript]
  Admin --> API
  Vue --> Auth[Supabase Auth]
  API --> DB[PostgreSQL : RPC et RLS]
  API --> Storage[Storage privé et URL signées]
  Admin --> Invite[Edge Function admin-invite]
  Vercel[Vercel : fichiers dist] --> Browser
```

```text
src/
  main.ts, App.vue, router.ts, types.ts
  views/                 pages visiteur, administration et vues historiques
  components/admin/      composants de l'administration
  components/visitor-mockup/  éléments visuels réutilisés et démonstration
  services/              Supabase, authentification, données et administration
  stores/                progression et état d'interface
  three/                 scène, caméra, disposition et ambiance
  assets/                CSS global, visiteur et administration
  admin/navigation.ts    définition de navigation administrateur
  data/                  jeux de données historiques/de démonstration
public/qr-codes/          cinq QR exportés et planche imprimable
supabase/                migrations et fonctions serveur existantes
server/                  backend historique, inutile au lancement frontend courant
scripts/                 configuration, exports et vérifications
tests/                   suites Node et navigateur
docs/                    guides, captures et présente passation
```

La navigation utilise `createWebHashHistory()` : les liens ont la forme `/#/connexion`, `/#/admin`, `/#/enquete/1/etape/1` ou `/#/e/101`.

## 4. Installation et lancement local

Commandes PowerShell, depuis le dossier où installer le dépôt :

```powershell
git clone --branch refonte/interface-finale --single-branch https://github.com/MohcineBoutahiri/Memorial.git
cd Memorial
node --version
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Renseigner les variables publiques ci-dessous dans .env.
npm.cmd run dev -- --host 127.0.0.1 --port 5176 --strictPort
```

Ouvrir `http://localhost:5176/#/`. Le backend Express n'est pas nécessaire. Demander au propriétaire les paramètres publics du projet et un compte technique adapté ; ne jamais utiliser ses identifiants personnels pour les tests. Le projet Supabase existant est partagé avec la production : un frontend local peut écrire dans ses données réelles.

### Variables d'environnement

| Variables | Usage |
| --- | --- |
| `VITE_SUPABASE_URL` | URL publique du projet Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé publique frontend ; les droits effectifs reposent sur RLS/RPC |
| `VITE_PUBLIC_SITE_URL` | Origine publique de référence, notamment pour les QR stables |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Configuration OAuth côté Supabase, fichier privé ; inutiles au lancement frontend ordinaire |
| `GOOGLE_ORIGIN_PROD`, `GOOGLE_ORIGIN_LOCAL`, `GOOGLE_CALLBACK_URL`, `SUPABASE_AUTH_PREVIEW_URLS` | Outillage de configuration des origines et callbacks, réservé au responsable Auth |
| `E2E_VISITOR_EMAIL`, `E2E_VISITOR_PASSWORD`, `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | Comptes techniques des tests, dans `.env.test` privé |
| `BASE_URL` | Origine cible facultative de Playwright ; sinon serveur local automatique |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FRONTEND_URL`, `AUTH_DB_PATH`, `PORT` | Backend historique uniquement |

Ne committer aucun fichier d'environnement privé. Toute variable `VITE_` est exposée au navigateur : aucun secret OAuth, token d'administration ou `SUPABASE_SERVICE_ROLE_KEY` ne doit y figurer. La clé de service reste exclusivement côté serveur.

Le lancement frontend n'exige **ni migration, ni seed, ni reconfiguration Auth**. Les commandes `auth:configure`, `auth:migrate`, `auth:admin` et les migrations SQL ne font pas partie de cette procédure.

## 5. Fonctionnement des espaces

### Visiteur

L'accueil est public. Le parcours et les QR demandent une session Supabase ; une destination interne demandée avant connexion est conservée. L'inscription, la connexion e-mail, Google PKCE et la récupération de mot de passe passent par `services/auth.ts`. Les données réelles sont chargées par `services/api.ts`, sans dépendre du JSON pilote.

La scène Three.js reste montée pendant le parcours. La caméra suit les lieux et les changements de vue ; confirmer l'arrivée ne recrée pas la scène et ne repositionne pas la caméra. Le plan est une représentation interne indicative, sans suivi GPS. Un repli 2D est disponible sans WebGL.

Les cinq QR publics `101` à `105` ouvrent les étapes correspondantes. Les exports de `public/qr-codes/` encodent les liens stables de production `https://memorial-indol.vercel.app/#/e/101` à `/105`. Le mode explicite « QR temporaires vers cette Preview » sert aux essais sur Preview ; ne pas remplacer les QR imprimés par ces liens temporaires.

Après « Je suis arrivé·e au point », le QR devient compact, son agrandissement reste disponible et la consigne prend le focus dans le panneau. Le dossier présente archives, photographies, indices et question. L'arrivée ouvre le dossier ; elle ne vaut pas réussite. L'accès aux étapes suivantes dépend des validations précédentes.

`stores/progress.ts` isole le cache local par utilisateur et enquête, puis synchronise réponses, notes, documents consultés, archives conservées et indices. Les RPC `merge_visitor_progress` et `validate_visitor_answer` portent la fusion et la validation. Le frontend ne transforme pas un choix local en réponse validée. **La limite serveur connue sur l'écriture directe des snapshots est détaillée en section 8.**

Les fenêtres Profil et Carnet s'affichent au-dessus de la scène. Le profil modifie prénom et nom, sans éditer rôle ou e-mail. Le carnet permet de retrouver ses éléments et de revoir une étape. La fresque rassemble les archives ouvertes et les résumés après les cinq réussites ; le fil rouge est narratif, sans relation historique inventée.

### Administration

`/#/admin` exige une session et le rôle `admin` provenant du profil Supabase. Les gardes du routeur complètent les contrôles serveur ; masquer un bouton ne constitue pas une permission.

L'espace contient dashboard, utilisateurs et fiches détaillées, statistiques, enquêtes, étapes, lieux, questions, archives/médiathèque, QR, invitations et profil. Recherche, filtres, pagination, formulaires, archivage réversible et export CSV accompagnent la gestion. Les CSV statistiques n'exportent pas les notes personnelles.

Les médias privés sont servis par URL signées ; leur renouvellement est géré dans les composants concernés. Les invitations passent par l'Edge Function `supabase/functions/admin-invite/index.ts`, avec contrôle de session et du rôle, validation des entrées et limitation de fréquence. Ne pas déplacer ses privilèges dans Vue.

### Supabase et Vercel

Le projet Supabase existant est `tknqwqrweynpzmifgyzd`. Auth gère les sessions ; PostgreSQL/RLS, les RPC et Storage encadrent les données. Les rôles applicatifs sont `visiteur` et `admin`. Une nouvelle Preview nécessitant Google doit disposer d'un callback autorisé pour son origine exacte ; cela relève du responsable de configuration, pas d'une modification frontend courante.

Vercel construit avec `npm ci` puis `npm run build`, publie `dist/` et applique les en-têtes de `vercel.json`. `git.deploymentEnabled=false` désactive les déploiements Git automatiques. Un push sur la branche ne constitue donc pas une publication. Aucun déploiement n'est demandé pour cette passation.

## 6. Guide pratique frontend

Chemins relatifs à la racine du clone. Plusieurs fonctions du parcours sont volontairement regroupées dans la même vue.

| Interface à modifier | Fichiers exacts et rôle |
| --- | --- |
| Landing et connexion | `src/views/VisitorLandingView.vue`, `src/views/VisitorLoginView.vue` ; récupération : `src/views/PasswordView.vue` |
| Navbar visiteur réelle | `src/views/VisitorJourneyView.vue` ; en-tête réutilisé : `src/components/visitor-mockup/VisitorHeader.vue` |
| Plan 3D et caméra | `src/three/fortScene.ts` ; disposition : `src/three/layout.ts` ; ambiance : `src/three/atmosphere.ts`, `src/three/ambience.ts` ; intégration dans `src/views/VisitorJourneyView.vue` |
| Étapes, arrivée et QR | `src/views/VisitorJourneyView.vue`, `src/services/api.ts` ; exports : `scripts/export-qr.mjs`, `public/qr-codes/manifest.json` |
| Questions et progression | `src/views/VisitorJourneyView.vue`, `src/stores/progress.ts` ; types : `src/types.ts` |
| Popup Profil et Carnet | `src/views/VisitorJourneyView.vue` ; profil en page autonome : `src/views/CompteView.vue` ; appels : `src/services/auth.ts` |
| Fresque finale | `src/views/VisitorJourneyView.vue`, `src/three/fortScene.ts`, `src/stores/progress.ts` |
| Sidebar et navbar administrateur | `src/components/admin/AdminLayout.vue`, `src/admin/navigation.ts`, `src/assets/admin.css` |
| Dashboard et statistiques | `src/components/admin/AdminDashboard.vue`, `src/components/admin/AdminInsights.vue`, `src/services/admin.ts` |
| Formulaires et tableaux | `src/views/AdminView.vue`, `src/components/admin/AdminDetails.vue`, `src/components/admin/AdminInvite.vue`, `src/services/admin.ts` |
| Médias et QR administrateur | `src/components/admin/AdminMediaThumb.vue`, `src/components/admin/AdminQrThumb.vue` |
| Couleurs, CSS et responsive | `src/assets/main.css`, `src/assets/visitor-mockup.css`, `src/assets/admin.css` ; vérifier aussi les styles du composant modifié |
| Routes et services communs | `src/router.ts`, `src/services/supabase.ts`, `src/services/authDestination.ts` |

Les anciennes vues `AccueilView.vue`, `ConnexionView.vue`, `EnqueteView.vue`, `EtapeView.vue` et `FresqueView.vue` ne pilotent pas le parcours visiteur courant. Les routes `/#/maquette/...` et `VisitorMockupView.vue`/`VisitorExperienceView.vue` restent des démonstrations séparées. Ne pas y corriger une anomalie observée sur `/#/enquete/...`.

Pour ajouter une page, créer `src/views/NouvellePageView.vue`, puis déclarer son import différé et sa route dans `src/router.ts`. Reprendre les métadonnées `requiresAuth` et `requiresAdmin` selon le besoin, avec le layout approprié. Utiliser `RouterLink` ou le routeur pour préserver la navigation avec hash et les gardes existantes.

Pour ajouter un composant, créer un fichier dans `src/components/` ou son sous-dossier métier avec `<script setup lang="ts">`, des props typées et des événements explicites ; l'importer dans sa vue parente. Garder les appels de données dans les services et l'état partagé dans Pinia.

Pour modifier une interface existante, partir de la route réelle puis de la table ci-dessus. Tester états de chargement, erreur, vide, connecté et verrouillé. Vérifier ordinateur et mobile, clavier et focus, sans contourner les règles de progression. Limiter les styles à leur espace : `.vm-real-journey`, `.vm-experience` ou `.admin-shell` selon le cas.

## 7. Design System

| Usage | Couleur |
| --- | --- |
| Vert principal | `#2f4f30` |
| Vert secondaire | `#5b8a72` |
| Doré / accent | `#d9a441` |
| Ivoire / fond | `#f4efe6` |

Les tokens administrateur sont dans `src/assets/admin.css`. Le visiteur conserve l'univers papier, archives, encre et fil rouge de `src/assets/visitor-mockup.css` ; les bases et polices sont dans `src/assets/main.css`. Fraunces sert aux titres, Inter aux textes ; Caveat et Special Elite donnent des accents manuscrits/documentaires. Les icônes sont des SVG Lucide.

Réutiliser les variables et composants existants, maintenir un focus visible, des contrôles lisibles sur smartphone et le respect de `prefers-reduced-motion`. Éviter les sélecteurs globaux qui affecteraient simultanément démonstration, parcours et administration.

## 8. État livré, preuves et limitations

**Fonctionnalités réalisées :** parcours réel des cinq étapes, archives et carnet, profil, QR stables et temporaires, scène persistante/repli 2D, fresque, administration refondue, médias privés, invitations et statistiques agrégées. La correction d'arrivée est livrée sur GitHub et dans la Preview indiquée en section 1.

Les rapports consignent un build TypeScript/Vite réussi et une campagne visiteur finale de **50 réussites, 0 échec, 6 exclusions** réservées aux origines Preview. La campagne distante avait 10 réussites et 2 attentes QR obsolètes ; après correction des tests, les 4 scénarios QR rejoués sur ordinateur/mobile ont réussi. Ces résultats historiques ne signifient pas que toute la phase 3 est validée. Aucun test applicatif complet n'a été relancé pour cette livraison documentaire.

Points à transmettre explicitement :

- **Sécurité bloquante avant publication publique :** l'audit phase 3 a démontré qu'un utilisateur authentifié pouvait écrire directement son propre snapshot `visitor_progress`, permettant de falsifier des validations. Le correctif SQL local cité en section 1 est préparé mais son application et sa validation ne sont pas attestées par la livraison actuelle. Les validations RPC et les contrôles frontend ne suffisent donc pas à garantir l'intégrité de la fresque ou des statistiques face à cette falsification. Reprendre sauvegarde, compatibilité, retour arrière non destructif et tests isolés avant toute application autorisée. Examiner les progressions historiques suspectes sans les modifier automatiquement.
- Le serveur peut retourner `unlocked: null` après fusion. Le frontend conserve l'arrivée locale ; une nouvelle session sans cache peut demander de confirmer à nouveau. Les notes et réussites ont été testées séparément en synchronisation.
- Les scans physiques des QR, la réception effective des e-mails et les scénarios complets de restauration restent à finaliser. Les tests de démarrage OAuth ne prouvent pas à eux seuls un consentement Google réel. Une validation personnelle antérieure de connexion/déconnexion ne remplace pas ces contrôles.
- Les images acceptées par la médiathèque sont JPEG, PNG et WebP, jusqu'à 5 Mo. L'upload PDF/audio et un lecteur de témoignages audio ne sont pas livrés. Le pilote ne publie pas d'audio.
- Le modèle courant prévoit une question par étape. Il ne fournit pas d'historique détaillé des tentatives, de taux de réussite par tentative ou de mesure réelle des vues/scans. Les statistiques sont des agrégats des états enregistrés, avec la réserve de sécurité ci-dessus.
- La suppression, suspension et réactivation de comptes ne disposent pas d'un service applicatif complet. Les opérations sensibles sur le dernier administrateur demandent une validation complémentaire des scénarios concurrents.
- Les listes sont paginées côté client après chargement ; l'activité récente est limitée à huit éléments. Le module Three.js produit un avertissement de taille d'environ 649 ko. Une optimisation reste possible.
- Le plan et les contenus historiques demandent une validation métier, géographique et des droits de diffusion avant ouverture publique. L'export PDF QR prêt à télécharger concerne les cinq QR pilotes ; les autres planches sont imprimables en HTML.

L'audit global phase 3 et la préparation définitive de production restent donc ouverts. Pour publier ultérieurement : traiter le point de sécurité avec le responsable backend, terminer les vérifications externes et de restauration, contrôler la nouvelle Preview et ses callbacks, puis demander la décision explicite de promotion. Ne pas appliquer toutes les migrations locales en bloc.

## 9. Tests et build

Depuis la racine, commandes PowerShell :

```powershell
# Vérification TypeScript et build Vite ; aucun déploiement.
npm.cmd run build
# Consultation du build local, dans un autre terminal.
npm.cmd run preview -- --host 127.0.0.1 --port 4173

# Tests Node ciblés de configuration et d'invitation, sans invitation réelle.
node --test tests/auth-config.test.mjs tests/email-templates.test.mjs tests/admin-invite.test.mjs tests/admin-preview-config.test.mjs
# Backend historique seulement : ce n'est pas la suite Supabase complète.
npm.cmd test
# Contrôle de livraison et de secrets après build.
node scripts/check-admin-release.mjs
```

Playwright utilise Chrome installé, un projet ordinateur et un projet mobile émulé, avec un worker. Si Chrome manque : `npx.cmd playwright install chrome`. Les tests authentifiés utilisent `.env` et `.env.test` privés :

```powershell
# Scénario d'arrivée sur les cinq étapes, avec fixtures techniques isolées.
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test tests/visitor-arrival.spec.ts
# Suite navigateur complète, après préparation de l'environnement de test.
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test
```

Le serveur Vite est lancé automatiquement si `BASE_URL` est absent. Pour viser une Preview, définir `$env:BASE_URL` à son origine exacte, puis supprimer cette variable après la campagne. Certaines suites créent des données ou régénèrent des captures suivies : utiliser uniquement des comptes techniques isolés, coordonner les tests sur la base partagée, examiner `git status` après exécution et ne pas indexer les captures automatiquement. Les tests serveur de sécurité et de rôles nécessitent une préparation et un nettoyage coordonnés avec le responsable backend ; ne pas les lancer simultanément avec les navigateurs utilisant les mêmes comptes.

Les noms de scripts, fichiers de commandes et chemins de cette documentation ont été contrôlés dans l'arborescence et `package.json`. Cette vérification documentaire ne prétend pas avoir exécuté toutes les commandes ci-dessus.

## 10. Contribution et ressources

```powershell
git switch refonte/interface-finale
git pull --ff-only origin refonte/interface-finale
git switch -c feat/description-courte
# Modifier et vérifier l'interface, puis le build et les tests pertinents.
git status --short
git add -- chemin/du/fichier-modifie
git diff --cached --check
git diff --cached
git commit -m "feat(frontend): description de la modification"
git push -u origin feat/description-courte
```

Ouvrir une Pull Request vers **`refonte/interface-finale`**, avec comportement attendu, captures ordinateur/mobile, tests et limites. Si le poste contient déjà des changements, les conserver et examiner le diff avant mise à jour ; ne pas utiliser de reset ou de push forcé. Une contribution frontend ne doit pas embarquer une migration, un secret, une modification Auth ou un déploiement implicite.

Références disponibles : [authentification](authentification.md), [configuration Google](configuration-google.md), [protocole de scan QR](PROTOCOLE_SCAN_QR.md), [audit initial](AUDIT_ET_PLAN.md), captures dans `docs/admin/phase2/` et `docs/visiteur/phase31/`. Le README et les premiers rapports comportent des références historiques : pour la branche actuelle, privilégier les routes et chemins de ce document.

Les rapports supprimés localement restent consultables dans GitHub au commit de référence, notamment le [rapport de validation finale](https://github.com/MohcineBoutahiri/Memorial/blob/cb2eaf45feeaadae35560ad83871762a1dc455ca/RAPPORT_VALIDATION_FINALE.md), le [rapport d'intégration visiteur](https://github.com/MohcineBoutahiri/Memorial/blob/cb2eaf45feeaadae35560ad83871762a1dc455ca/RAPPORT_INTEGRATION_VISITEUR.md) et le [rapport de refonte administrateur](https://github.com/MohcineBoutahiri/Memorial/blob/cb2eaf45feeaadae35560ad83871762a1dc455ca/RAPPORT_REFONTE_ADMIN.md).
