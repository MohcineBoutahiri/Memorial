# Refonte de l’administration Memorial

## Périmètre et état de livraison

Branche : `refonte/administration`, créée à partir de `75c4a07`.
Le travail local de la première session a été conservé, sans reset ni nettoyage.
La livraison concerne exclusivement l’administration. Les vues publiques, le routeur de visite,
l’authentification, les fichiers privés d’environnement, OAuth et SMTP sont conservés.

Commit initial de refonte : `d8996f04de0f187613b3f965eb964ede663757e5`.
Commit d’interface final : `5baff55c1ee97adb521db6c1b6964fe00dc24124`, avec la correction
du confinement des filtres sur smartphone et sa vérification automatique.
Message : `feat(admin): redesign management dashboard and improve editorial workflows`.
La branche est poussée vers `MohcineBoutahiri/Memorial`, sans push forcé.

Preview Vercel, état READY vérifié :
[Memorial Preview](https://memorial-iqa0bhnct-mohcineboutahiris-projects.vercel.app).
[Connexion](https://memorial-iqa0bhnct-mohcineboutahiris-projects.vercel.app/#/connexion?redirect=%2Fadmin).
[Administration](https://memorial-iqa0bhnct-mohcineboutahiris-projects.vercel.app/#/admin).
Le compte utilisé doit déjà posséder le rôle administrateur. Aucun compte n’a été promu automatiquement.
Déploiement : `dpl_ApHrb2WvzfcuThP1g8kbupnvfSYi`, dans le projet Vercel Memorial existant,
avec la branche `refonte/administration`, sans cible production.
Le rapport, un contrôle de Preview reproductible et les résultats de validation sont livrés
dans un commit supplémentaire, sans changement du code d’interface déployé.
La production reste `https://memorial-indol.vercel.app` ; aucune fusion ni promotion n’est prévue.

## Audit et architecture

L’administration existante disposait déjà de créations/modifications d’enquêtes, d’étapes et de questions,
de lieux, de fiches d’archives, d’un import Storage privé, d’exports QR et d’un changement de rôle serveur.
Ces opérations ont été réutilisées. Il n’existait pas de suppression éditoriale ; le retrait de publication
reste l’action réversible proposée, avec confirmation.

Problèmes identifiés et traités : navigation mobile incomplète au clavier, état de sidebar non mémorisé,
typographie visiteur appliquée à l’administration, tableaux difficiles sur téléphone, absence de pagination
et de filtres, questions uniquement accessibles dans les étapes, absence du compteur de documents,
nom Google absent de l’annuaire lorsque prénom/nom ne sont pas renseignés, activité affichant des identifiants,
et récupération limitée arbitrairement à 500 lignes.

| Fichier | Responsabilité |
| --- | --- |
| `src/components/admin/AdminLayout.vue` | Sidebar, navbar, compte, focus, navigation mobile |
| `src/admin/navigation.ts` | Rubriques, libellés, icônes et descriptions partagées |
| `src/assets/admin.css` | Variables et composants visuels limités à l’administration |
| `src/views/AdminView.vue` | Écrans, filtres, pagination, formulaires et aperçus |
| `src/services/admin.ts` | Données Supabase, indicateurs, RPC éditoriales et exports QR |
| `supabase/migrations/20261213195550_admin_profile_directory.sql` | Annuaire administratif sécurisé |

La route existante `/admin/:section?` conserve ses contrôles de session et de rôle.
Les tables utilisées sont `enquetes`, `etapes`, `questions`, `reponses`, `lieux`, `archives`,
`profiles`, `qr_codes`, `activity` et `site_settings`. `visitor_progress` conserve son fonctionnement.
Les anciennes tables Express ne deviennent pas la source de l’administration Supabase.

## Design system

| Usage | Valeur |
| --- | --- |
| Sidebar ardoise | `#1E293B` |
| Primaire vert profond | `#334E41` |
| Accent doré | `#B49A65` |
| Fond ivoire | `#F8F6F0` |
| Texte secondaire sur blanc | `#64748B` |
| Surfaces | `#FFFFFF` |
| Texte secondaire renforcé sur ivoire | `#59677B` |

Variables partagées : espacements 4/8/12/16/20/24/32/40 px, typographie sans sérif,
rayon 8 px, bordures sobres, ombres discrètes, couleurs d’erreur et de validation,
états de survol, de focus et de désactivation. L’accent doré sert aux repères et aux états actifs.
Les textes sur ivoire ont été renforcés après détection d’un contraste insuffisant par axe.

La sidebar se réduit à 80 px, mémorise son état sur l’appareil et expose des infobulles.
Sous 900 px, elle devient un panneau avec fermeture, focus contenu, boucle de tabulation et Échap.
Le contenu arrière devient inerte pendant l’ouverture. Le focus revient au bouton après fermeture.
Les tableaux deviennent des fiches sous 600 px ; les formulaires restent utilisables au téléphone.
Le lien d’évitement préserve le routage Hash de Vue.

## Fonctionnalités disponibles

- Tableau de bord et statistiques : comptes exacts Supabase des enquêtes, publications, brouillons,
  étapes, documents, utilisateurs, QR associés, lieux et questions ; activité éditoriale existante.
  Aucun nombre de visites ou de scans inventé. Les contenus de travail et fixtures E2E sont inclus.
- Enquêtes et étapes : création, modification, recherche, filtres, pagination 10/25/50,
  publication, prévisualisation administrative et réorganisation atomique existante.
- Questions : rubrique dédiée, lecture des réponses et édition via la même opération transactionnelle
  que les étapes. L’enregistrement depuis cette rubrique a été corrigé.
- Lieux : plan schématique existant avec repères Supabase, légende et édition des coordonnées.
- Archives : recherche, filtres par enquête et publication, source/cote/crédits/droits,
  validation de légende, import JPEG/PNG/WebP limité à 5 Mo et aperçu autorisé.
  L’organisation repose sur les fiches et leur association aux étapes/enquêtes ; aucun dossier fictif.
- Utilisateurs : nom d’affichage, prénom/nom renseignés, e-mail, rôle, date de création,
  recherche et filtre de rôle. Les informations Google manquantes ne sont pas inventées.
- QR : recherche par code, étape ou enquête, filtre par enquête, aperçu, PNG, SVG,
  copie du lien, téléchargement de planche HTML imprimable et PDF pilote des cinq QR.
- Paramètres : consultation du domaine stable et des formats ; pas de modification des secrets
  ni de changement du domaine risquant d’invalider les QR déjà imprimés.

Les données sont réelles. Des contenus techniques E2E préexistants restent en brouillon.
Les tests éditoriaux ajoutent des fixtures identifiables ; ils ne suppriment aucun contenu historique.
La pagination d’affichage est locale après récupération des lignes par lots de 250 ; une pagination
entièrement serveur pourra être envisagée si le volume du fonds augmente fortement.

## Supabase et sécurité

La migration `20261213195550_admin_profile_directory` est appliquée et son enregistrement distant vérifié.
Elle ajoute uniquement une RPC de lecture : `public.admin_profile_directory()`.
Elle ne modifie aucun compte, rôle, secret, paramètre Auth ni politique RLS existante.

La fonction `SECURITY DEFINER` utilise un `search_path` vide et vérifie
`memorial_private.is_admin()` avant toute lecture. L’accès anonyme est révoqué.
L’appartenance au rôle administrateur et la session serveur active restent nécessaires.
Seuls les champs autorisés sont retournés ; les métadonnées Google complètes ne sont pas exposées.
Le nom Google sert exclusivement à l’affichage, jamais à l’autorisation.
Deux comptes possèdent actuellement un nom Google utilisable, sans divulgation de leur identité dans ce rapport.

Le changement de rôle continue de passer par `admin_set_role` et ses contrôles serveur.
Les visiteurs ne lisent pas les profils des autres utilisateurs et ne modifient pas leur rôle.
Les tables publiques inspectées ont toutes RLS activée. Le bucket `memorial-medias` reste privé.
Les aperçus Storage utilisent des liens signés de 60 secondes ; leur création est contrôlée par les politiques.
Un lien déjà émis peut rester valable jusqu’à son expiration après retrait, conformément au fonctionnement existant.

## Captures et validation visuelle

Les captures antérieures viennent du déploiement immuable de l’ancienne interface, correspondant au code
antérieur à la refonte. Les captures finales viennent du code local refondu connecté au même Supabase.
Les nombres peuvent évoluer entre captures du fait des tests ; aucune donnée d’illustration n’est injectée.
Les données personnelles de l’annuaire ne sont pas publiées dans les captures.

Les quatre formats sont 1920 × 1080, 1440 × 900, 768 × 1024 et 390 × 844.
Les tests parcourent les dix rubriques à chaque format, contrôlent les débordements horizontaux,
les filtres, la pagination, les formulaires, la navigation et les contrastes axe WCAG A/AA.

| Page | Avant | Après |
| --- | --- | --- |
| Dashboard ordinateur | [Avant](docs/admin/captures/avant-dashboard-1920.png) | [Après](docs/admin/captures/apres-dashboard-1920.png) |
| Enquêtes téléphone | [Avant](docs/admin/captures/avant-enquetes-390.png) | [Après](docs/admin/captures/apres-enquetes-390.png) |
| Archives tablette | [Avant](docs/admin/captures/avant-archives-768.png) | [Après](docs/admin/captures/apres-archives-768.png) |

Toutes les captures sont dans [docs/admin/captures](docs/admin/captures).
43 captures sont conservées : 12 avant et 31 après, couvrant sept rubriques finales aux quatre formats,
ainsi que les formulaires ordinateur/mobile et la navigation mobile ouverte.
[Formulaire mobile](docs/admin/captures/apres-formulaire-390.png) ·
[Navigation mobile](docs/admin/captures/apres-navigation-390.png).
Le script `scripts/capture-admin.mjs` permet de les reproduire avec les comptes privés de test.

## Tests et contrôles

| Campagne | Réussis | Échoués finaux | Ignorés |
| --- | ---: | ---: | ---: |
| Suite navigateur locale complète | 56 | 0 | 14 |
| Compléments locaux : exports médias/QR et édition des questions, ordinateur/mobile | 4 | 0 | 0 |
| Node historique et configuration Auth | 16 | 0 | 0 |
| Rendu des modèles d’e-mails | 1 | 0 | 0 |
| Supabase : annuaire, permissions, Storage, réorganisation et conservation des QR | 4 | 0 | 0 |
| Vérification locale du correctif de filtre à 390 px | 1 | 0 | 0 |
| Suite complète sur la Preview finale réelle | 60 | 0 | 12 |

Les campagnes complémentaires répètent certains scénarios éditoriaux après ajout de contrôles ;
elles ne représentent pas uniquement des scénarios distincts.
La campagne distante finale contient 72 exécutions, dure 5,5 minutes et se termine avec un code de sortie 0.
TypeScript (`vue-tsc --noEmit`) et build Vite de production réussis.
Le contrôle des valeurs privées connues a réussi sur le build et les sources indexées.
Le script `scripts/check-admin-preview.mjs` a aussi contrôlé 12 ressources JavaScript/CSS
réellement chargées depuis la Preview et vérifié la copie du lien historique `101` dans le presse-papiers.
Les fichiers privés d’environnement sont ignorés par Git. Les styles administratifs sont tous
limités à `.admin-shell`, et le diff confirme l’absence de modifications des sources Auth,
des vues de connexion/profil, du routeur et des cinq exports QR existants.

Commandes de reproduction :

```powershell
npm.cmd run build
node --test server/auth.test.js tests/auth-config.test.mjs tests/email-templates.test.mjs
node --env-file=.env --env-file=.env.test --test tests/security.test.mjs tests/admin-directory.test.mjs
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test
$env:BASE_URL='https://memorial-iqa0bhnct-mohcineboutahiris-projects.vercel.app'
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test
node --env-file=.env --env-file=.env.test scripts/check-admin-preview.mjs
node scripts/check-admin-release.mjs
```

Les tests serveur et navigateur utilisant les mêmes comptes se lancent successivement.

Les échecs intermédiaires ont permis de corriger les labels des champs obligatoires,
le contraste secondaire, le retour du focus mobile et le débordement des filtres d’enquête.
Une campagne distante intermédiaire a aussi rencontré une collision locale de fichiers de traces ;
elle est remplacée par une campagne finale isolée sur la version corrigée.
Le test éditorial a été adapté à la pagination
et attend le titre de la nouvelle route avant d’agir, pour éviter de cliquer sur l’écran précédent.

### Explication des 38 anciens tests ignorés

Il s’agissait de 38 exécutions sur trois campagnes, pas de 38 scénarios différents :
14 localement, 12 en Preview et 12 en production.
Les six scénarios marqués manuels dans `tests/public.spec.ts` sont exécutés sur deux profils navigateur :
inscription avec vrai e-mail, confirmation dans la messagerie, consentement Google réel,
récupération par e-mail, scénario administratif complet et synchronisation entre appareils.
Les deux derniers ont désormais des tests réels dédiés dans `auth-admin.spec.ts` et `security.test.mjs` ;
les marqueurs historiques restent présents pour ne pas modifier inutilement la suite visiteur.
Les deux cas supplémentaires locaux sont les contrôles d’en-têtes HTTP distants, non applicables à Vite.
Ces tests ignorés ne sont jamais comptés comme réussis.

Google OAuth conserve son code et ses paramètres fonctionnels. Le lancement PKCE et les retours invalides
sont couverts automatiquement ; le consentement Google réel, déjà validé auparavant, n’est pas présenté
comme une nouvelle validation humaine pendant cette refonte.
La connexion administrative par e-mail est celle utilisée pour vérifier la Preview ; aucune nouvelle
origine OAuth Preview n’a été ajoutée aux paramètres fonctionnels.

## Retour arrière et limites

La production n’étant pas remplacée, le retour arrière visuel consiste à cesser d’utiliser la Preview.
Le domaine de production a été revérifié : il pointe toujours vers
`dpl_8xUWsTuG9LBDbtainJxAMJsTux7P`, commit `53d3ec0e3936be5db058a29ca972ea45469b9ce1`.
Ne pas fusionner la branche avant revue. Les configurations Vercel/Supabase/OAuth/SMTP restent existantes.
La RPC additive peut rester installée sans incidence sur l’ancienne interface ; sa suppression éventuelle
nécessite une migration explicite après abandon de tous les fronts qui l’utilisent.

Limites conservées : aucune statistique de scans collectée, PDF statique limité aux cinq QR pilotes,
formats d’import image uniquement, absence de suppression définitive des contenus,
prénom/nom des comptes Google à compléter lorsqu’ils n’ont pas été renseignés,
et avertissement Vite préexistant pour le module 3D de plus de 500 Ko.
