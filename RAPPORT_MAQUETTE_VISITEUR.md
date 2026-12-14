# Memorial — Première maquette du parcours visiteur

## Phase 1.2 — Expérience immersive corrigée (état actuel)

La landing et la connexion de la première proposition sont conservées. Après une connexion **simulée**, l’entrée se fait désormais sur **http://localhost:5176/#/maquette/experience**. Depuis un navigateur neuf, ouvrir [l’accueil de la maquette](http://localhost:5176/#/maquette/accueil), puis choisir « Découvrir » et « Continuer avec Google » ; ce dernier reste un bouton de démonstration et n’utilise aucun compte réel.

Le composant `src/views/VisitorExperienceView.vue` monte directement le moteur `FortScene` existant. Le même canvas demeure présent pendant toute la visite, les cinq déplacements de caméra, le retour au plan, la consultation des tirages et l’ouverture du profil ou du carnet. `src/three/fortScene.ts` garde ses lieux, marqueurs, transitions, panorama, gyroscope et tirages ; il reçoit une fonction de pause des contrôles pendant les modales et une exposition de cinq photographies dans la vue finale. Le fil rouge du plan représente **l’ordre narratif des lieux**, et il est masqué dans la fresque : aucune relation entre personnes non documentée n’est tracée. La galerie accessible sur le côté accompagne l’exposition 3D ; elle n’est plus l’unique fresque.

Les archives, indices, consignes, questions, lieux et coordonnées viennent du dossier pilote existant. Le panneau ivoire permet de consulter les documents, d’ouvrir un tirage (recto/verso si disponible), de répondre, de noter, d’enregistrer et de valider. Les étapes terminées, actuelle et verrouillées sont distinguées dans les marqueurs 3D et la barre de progression. Un QR de démonstration, par exemple `/#/maquette/e/102`, conserve sa cible après l’écran de connexion ; l’étape 102 reste verrouillée tant que la précédente n’est pas classée. Les QR imprimés restent `/#/e/101` à `/#/e/105` sur le site réel, avec son authentification et ses règles de progression déjà en place.

Le menu de compte de la scène comporte **Profil** et **Carnet**. La déconnexion a son propre bouton. Le profil fictif et les cinq onglets du carnet s’ouvrent en modales avec fermeture par croix/Échap, gestion du focus et défilement interne. « Revoir l’étape » ferme le carnet et déplace la caméra sans retirer les validations. Les réponses et notes de la maquette sont enregistrées dans `memorial:visitor-mockup:v1`, distinct de la progression réelle. Sans WebGL, le plan d’archive sert de fond 2D et les mêmes commandes restent utilisables. Les anciens liens de maquette vers les pages `depart`, `etape`, `fresque`, `carnet` et `profil` redirigent vers cette expérience unique.

### Captures de la phase 1.2

| Vue | Ordinateur | Smartphone |
|---|---|---|
| Landing | [Voir](docs/visiteur/captures/phase12-landing-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-landing-smartphone.png) |
| Connexion | [Voir](docs/visiteur/captures/phase12-connexion-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-connexion-smartphone.png) |
| Plan 3D | [Voir](docs/visiteur/captures/phase12-plan3d-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-plan3d-smartphone.png) |
| Étapes 101 à 105 | [101](docs/visiteur/captures/phase12-etape-101-ordinateur.png), [102](docs/visiteur/captures/phase12-etape-102-ordinateur.png), [103](docs/visiteur/captures/phase12-etape-103-ordinateur.png), [104](docs/visiteur/captures/phase12-etape-104-ordinateur.png), [105](docs/visiteur/captures/phase12-etape-105-ordinateur.png) | [101](docs/visiteur/captures/phase12-etape-101-smartphone.png), [102](docs/visiteur/captures/phase12-etape-102-smartphone.png), [103](docs/visiteur/captures/phase12-etape-103-smartphone.png), [104](docs/visiteur/captures/phase12-etape-104-smartphone.png), [105](docs/visiteur/captures/phase12-etape-105-smartphone.png) |
| Fresque 3D | [Voir](docs/visiteur/captures/phase12-fresque3d-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-fresque3d-smartphone.png) |
| Popup Profil | [Voir](docs/visiteur/captures/phase12-popup-profil-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-popup-profil-smartphone.png) |
| Popup Carnet | [Voir](docs/visiteur/captures/phase12-popup-carnet-ordinateur.png) | [Voir](docs/visiteur/captures/phase12-popup-carnet-smartphone.png) |
| Repli 2D | [Voir](docs/visiteur/captures/phase12-repli2d.png) | — |

### Fichiers et vérifications

Nouveaux : `src/views/VisitorExperienceView.vue`, `tests/visitor-immersive.spec.ts`. Adaptés : `src/router.ts`, `src/three/fortScene.ts`, `src/visitor-mockup/model.ts`, `src/assets/visitor-mockup.css`, `src/components/visitor-mockup/VisitorHeader.vue`, `src/views/VisitorMockupView.vue`, `tests/visitor-mockup.spec.ts`. `src/App.vue` conserve l’affichage direct des routes de maquette. Les fichiers d’administration, les tables Supabase, OAuth, SMTP et les archives originales ne sont pas modifiés.

Les tests de la maquette vérifient la landing, la connexion simulée, le canvas 3D, cinq étapes et QR, questions, notes, sauvegarde, modales, clavier, fresque, retour au carnet, repli 2D et absence de débordement. La campagne isolée `tests/visitor-immersive.spec.ts tests/visitor-mockup.spec.ts --project=desktop` a donné **7 réussites, 0 échec** (dont les formats ordinateur et smartphone). Les contrôles axe WCAG automatisés passent sur la vue générale et sur les écrans de landing et de connexion aux quatre dimensions testées. TypeScript et build de production ont réussi ; le contrôle des fichiers privés n’a détecté aucun secret. Les captures ont été examinées sur ordinateur et smartphone. L’avertissement de taille du moteur Three.js était déjà présent.

**Limite de vérification externe :** l’accès au service Supabase de test était indisponible pendant cette session. Quatre tests de connexion réelle ont affiché « Le service de connexion est indisponible » ou ont attendu le profil après une connexion non établie ; ils ne prouvent pas une régression causée par la maquette. Quatre scénarios de `tests/public.spec.ts` attendent encore un parcours sans session, alors que le contrôle d’accès a été ajouté dans une phase antérieure ; ils doivent être actualisés séparément. Le refus des routes protégées sans session est passé. La scène 3D et les modales ont été vérifiées localement ; aucun essai physique sur téléphone ni validation humaine de Google n’a été réalisé dans cette phase.

### Historique de la première proposition

Les sections ci-dessous décrivent la phase 1.1, avant le retour de la scène 3D. Ses pages indépendantes sont désormais redirigées vers l’expérience ci-dessus ; les captures antérieures restent disponibles pour comparaison.

## Accès et périmètre

Branche locale : `maquette/parcours-visiteur`, créée depuis `refonte/administration` au commit `f1db4bd`. Aucun push ni déploiement effectué pour ce lot.

Ouvrir **http://localhost:5176/#/maquette/accueil** lorsque Vite est démarré :

```powershell
cd D:\paris8\Pr.khldoun\j-memorial\traces-de-la-memoire
npm.cmd run dev -- --port 5176 --strictPort
```

La barre supérieure permet de parcourir les sept écrans directement. « Site actuel » revient au parcours existant. L’accueil public, l’authentification réelle et l’administration gardent leurs routes et leurs composants.

Il s’agit d’une **maquette interactive**, pas du remplacement du site public. Les boutons e-mail et Google simulent l’accès à l’expérience ; ils n’envoient aucun identifiant, ne créent aucun compte et n’ouvrent pas OAuth. L’inscription et la récupération disposent de leurs états d’interface, sans envoi d’e-mail. Le profil fictif est modifiable localement. Les mentions de démonstration sont visibles dans l’interface.

## Lecture de la référence

Le dossier `references/` contient une image : `image1.png`, planche des six moments du parcours et du menu profil. Elle a été examinée directement : navigation vert profond, matière papier, accents dorés, dossiers photographiques, carte QR, tableau de connexions rouges et carnet.

La composition reprend ces principes en les adaptant à de vrais écrans responsive : grandes marges, typographie éditoriale, photographies encadrées, navigation commune, actions hiérarchisées. La planche reste intacte ; elle n’est pas transformée en image de fond contenant du faux texte. Les visuels du site proviennent des archives déjà présentes dans `public/archives/`. Le tirage de l’entrée est tourné à l’affichage par CSS pour faciliter sa lecture, sans modifier l’original.

## Mini design system

Les variables sont centralisées dans `src/assets/visitor-mockup.css`, sous `.vm-shell` ; aucun sélecteur n’altère l’administration ou les vues existantes.

| Élément | Proposition |
|---|---|
| Palette | Or `#d9a441`, vert `#2f4f30`, vert doux `#5b8a72`, ivoire `#f4efe6` |
| Navigation | Vert sombre `#192d24`, texte ivoire, repères dorés |
| Typographies | Fraunces pour les titres, Inter pour la lecture et les formulaires ; Special Elite et Caveat ponctuellement pour les légendes |
| Espacement | Échelle 8, 16, 24, 32, 48, 80 px ; contenu limité à 1240 px |
| Cartes | Angles 12–16 px, surfaces claires, bordures sobres, ombres discrètes |
| Boutons | Or pour découvrir/démarrer, vert pour confirmer, contour pour les actions secondaires ; hauteur principale 50 px |
| Champs | Libellés visibles, hauteur 48 px, textes de 16 px, focus contrasté |
| États | Écran vide, recherche sans résultat, archive enregistrée, progression, confirmation locale, étape/écran absent, stockage indisponible |
| Accessibilité | Lien d’évitement, landmarks, labels, focus sur le contenu après navigation, menu natif clavier et Échap, réduction des mouvements |

## Écrans et interactions

| Route après `/#/maquette/` | Contenu |
|---|---|
| `accueil` | Hero, collage d’archives, bouton Découvrir vers la connexion, trois principes, cinq étapes, présentation du projet |
| `connexion` | E-mail, mot de passe affichable/masquable, Google simulé, inscription, récupération, retour vers le départ |
| `depart` | Scène immersive photographique 2D, démarrer/reprendre, présentation du dossier |
| `etape?id=101` à `etape?id=105` | Navigation entre étapes, archive, consigne, lieu, source, crédits, droits, QR unique, sauvegarde et notes |
| `fresque` | Cinq documents accessibles, organisation visuelle par fils rouges, bilan calculé sur la visite de démonstration |
| `carnet` | Documents sauvegardés, recherche, notes, progression, liens pour revoir/reprendre une étape |
| `profil` | Prénom/nom de démonstration modifiables, adresse fictive, confirmation locale, accès au carnet |

Le menu de compte propose **Profil** et **Carnet**. Après connexion simulée, la navbar montre le prénom et la commande de déconnexion, qui ramène à l’accueil de la maquette.

Les titres, consignes, lieux et métadonnées des documents viennent du dossier pilote existant. Les identités historiques non validées restent explicitement à confirmer. Les fils rouges représentent l’organisation du dossier, **pas des liens historiques démontrés**.

Les SVG QR 101–105 existants sont réutilisés tels quels. Leurs liens pointent toujours vers `https://memorial-indol.vercel.app/#/e/101` à `/105`. L’ouverture réelle est annoncée et se fait dans un autre onglet. La maquette ne change ni les QR ni les règles de progression du site public.

## Structure et fichiers

| Fichier | Responsabilité |
|---|---|
| `src/views/VisitorMockupView.vue` | Composition et navigation des sept écrans |
| `src/components/visitor-mockup/VisitorHeader.vue` | Navbar, menu de compte, sortie de démonstration |
| `src/components/visitor-mockup/ArchiveCard.vue` | Carte sauvegardable et retour à l’étape |
| `src/components/visitor-mockup/ArchiveVisual.vue` | Affichage des archives et orientation du tirage d’entrée |
| `src/visitor-mockup/model.ts` | Adaptation des cinq étapes, état local et stockage indépendant |
| `src/assets/visitor-mockup.css` | Variables et composants visuels responsive isolés |
| `src/router.ts` | Une route facultative `/maquette/:screen?`, chargée à la demande |
| `src/App.vue` | Affichage direct de cette route sans le cadre 3D existant |
| `tests/visitor-mockup.spec.ts` | Vérification des écrans, du parcours, du stockage et captures |
| `docs/visiteur/captures/` | Aperçus ordinateur et smartphone |

Le stockage utilise uniquement `memorial:visitor-mockup:v1`. Les données sont validées à la lecture ; le carnet réel `traces-memoire:progression:v1` est conservé. Aucune modification Supabase, OAuth, SMTP, Vercel, des secrets ou des composants administratifs.

## Captures

Les captures sont produites par les tests Playwright. Les vues ci-dessous présentent les pages complètes, en plus des contrôles dans un viewport réel.

| Page | Ordinateur 1440 px | Smartphone 390 px |
|---|---|---|
| Landing | [Voir](docs/visiteur/captures/accueil-1440.png) | [Voir](docs/visiteur/captures/accueil-390.png) |
| Connexion | [Voir](docs/visiteur/captures/connexion-1440.png) | [Voir](docs/visiteur/captures/connexion-390.png) |
| Début d’enquête | [Voir](docs/visiteur/captures/depart-1440.png) | [Voir](docs/visiteur/captures/depart-390.png) |
| Étape et QR | [Voir](docs/visiteur/captures/etape-1440.png) | [Voir](docs/visiteur/captures/etape-390.png) |
| Fresque | [Voir](docs/visiteur/captures/fresque-1440.png) | [Voir](docs/visiteur/captures/fresque-390.png) |
| Carnet vide | [Voir](docs/visiteur/captures/carnet-1440.png) | [Voir](docs/visiteur/captures/carnet-390.png) |
| Profil | [Voir](docs/visiteur/captures/profil-1440.png) | [Voir](docs/visiteur/captures/profil-390.png) |
| Carnet rempli | [Voir](docs/visiteur/captures/carnet-rempli-desktop.png) | [Voir](docs/visiteur/captures/carnet-rempli-mobile.png) |
| Menu du profil | [Voir](docs/visiteur/captures/menu-profil-desktop.png) | [Voir](docs/visiteur/captures/menu-profil-mobile.png) |

## Vérification

- TypeScript et build de production : réussis. L’avertissement de taille du chunk Three.js existant persiste ; ce lot n’ajoute pas de moteur 3D.
- Contrôle du build : aucune valeur privée connue détectée, fichiers d’environnement privés toujours ignorés.
- 10 tests maquette réussis : sept écrans aux formats 1920 × 1080, 1440 × 900, 768 × 1024 et 390 × 844, sous les deux projets Playwright ; contrôles WCAG automatisés, images chargées et absence de débordement horizontal.
- Parcours complet vérifié sous Chromium ordinateur et émulation tactile : entrée, cinq QR, carnet, note persistante après actualisation, modification du profil fictif, menu clavier/Échap, déconnexion, étape invalide et préservation de la clé de progression réelle.
- 17 tests Node existants réussis : serveur d’authentification historique, configuration sécurisée et modèles d’e-mails. Ils ne constituent pas une nouvelle validation humaine de Google OAuth.
- Les deux tests navigateur existants de refus des routes protégées et des formulaires d’inscription/récupération passent sur ordinateur et mobile : 4 réussites. Bilan de la campagne navigateur finale : **14 réussis, 0 échec, 0 ignoré**.

Commandes de reproduction :

```powershell
node node_modules/@playwright/test/cli.js test tests/visitor-mockup.spec.ts
node node_modules/@playwright/test/cli.js test tests/public.spec.ts --grep "Routes administrateur|Inscription, récupération"
node --test server/auth.test.js tests/auth-config.test.mjs tests/email-templates.test.mjs
npm.cmd run build
node scripts/check-admin-release.mjs
git diff --check
```

## Limites et prochaine intégration

Cette proposition valide l’interface et ses interactions locales. La connexion, la modification du profil réel et la synchronisation Supabase devront être raccordées aux services existants **après validation visuelle**, sans réécrire leur logique. L’immersion utilise une photographie 2D ; le moteur 3D actuel reste disponible sur le site existant. La progression de démonstration est librement consultable et ne simule pas les validations pédagogiques du parcours réel.

La fresque ne fournit pas de biographies inventées : les parcours individuels et leurs relations nécessitent les contenus validés par l’équipe historique. Les tests de contraste automatisés complètent la revue des captures mais ne remplacent pas un audit manuel complet avec lecteurs d’écran ni des essais sur appareils physiques.
