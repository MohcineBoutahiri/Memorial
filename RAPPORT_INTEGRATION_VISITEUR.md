# Intégration de l’interface visiteur — phase 1.3

## Phase 1.5 — visibilité QR et retour après connexion

Le 14 décembre 2026, la production `memorial-indol.vercel.app` exécute encore le commit `53d3ec0` de `ameliorations/auth-front` : son ancienne interface 3D ne contient pas les nouveaux panneaux QR. La Preview précédente `memorial-14pqgtrel-mohcineboutahiris-projects.vercel.app` exécute `23456be` sur `maquette/parcours-visiteur`. Lors d’un essai Google démarré sur cette Preview, Opera est arrivé sur `memorial-indol.vercel.app/#/profil`. L’origine Preview était absente des redirections privées Supabase autorisées. Le callback non autorisé a donc ramené le navigateur au site public. La production n’a pas été remplacée.

La destination par défaut est désormais centralisée : `/enquete/1` pour le visiteur, `/admin` pour l’administrateur. Une cible QR interne avec ses paramètres et une étape explicitement demandée restent prioritaires. Le callback PKCE, la connexion e-mail et l’inscription partagent cette règle ; la récupération du mot de passe conserve sa route dédiée. Le QR du dossier occupe désormais le haut du panneau, avant la consigne et les archives, avec une image 172 × 172 sur fond blanc, un agrandissement et les liens stables imprimés. Le panneau montre le QR actif même si l’étape est verrouillée ; l’ouverture du contenu reste soumise à la progression. Le carnet et le mode QR temporaire Preview subsistent.

Preview finale : [memorial-hmw4ymd6t-mohcineboutahiris-projects.vercel.app](https://memorial-hmw4ymd6t-mohcineboutahiris-projects.vercel.app/#/), déploiement `dpl_6tiiq5AXrHX7RpdZHPS1zBf1peMx`, `READY`, `target: null`, commit `5dc100d` de `maquette/parcours-visiteur`. La production reste sur `53d3ec0` et n’a pas été modifiée. La liste Auth Supabase lue après application contient `https://memorial-hmw4ymd6t-mohcineboutahiris-projects.vercel.app/**` en plus des URL précédentes ; la Site URL reste `https://memorial-indol.vercel.app`. Les modèles e-mail et SMTP n’ont pas été inclus dans la mise à jour. Les identifiants Google locaux ont été utilisés par le script Auth existant sans en publier la valeur.

Test manuel Opera : la connexion Google commencée sur la nouvelle Preview est revenue sur `https://memorial-hmw4ymd6t-mohcineboutahiris-projects.vercel.app/#/enquete/1`, domaine inchangé. La scène 3D et le panneau QR 101 ont été inspectés visuellement ; les routes QR 102 à 105 montrent chacune leur QR et l’état verrouillé. Une capture de la session Google figure dans la conversation de revue. Les captures enregistrées avec le compte de test dédié sur **la Preview réelle** montrent [QR 101](docs/visiteur/captures/phase15-preview-qr-101.png), [102](docs/visiteur/captures/phase15-preview-qr-102.png), [103](docs/visiteur/captures/phase15-preview-qr-103.png), [104](docs/visiteur/captures/phase15-preview-qr-104.png), [105](docs/visiteur/captures/phase15-preview-qr-105.png), [l’agrandissement 101](docs/visiteur/captures/phase15-preview-qr-101-agrandi.png) et [les cinq QR dans le carnet](docs/visiteur/captures/phase15-preview-carnet-qr.png).

Résultats : TypeScript et build de production réussis ; aucun secret privé recherché dans les fichiers de build ; 7 tests API et 9 tests de configuration Auth réussis ; 17 tests navigateur locaux réussis et 1 ignoré car réservé à une Preview ; 4 tests QR sur la Preview réussis, y compris le QR temporaire et son retour après connexion ; 2 tests accueil/admin sur la Preview réussis ; 4 contrôles RLS, annuaire et Storage réussis. Le scénario profil/refus admin/déconnexion passe après correction d’une assertion devenue obsolète. Le premier lancement e-mail avait échoué car le navigateur de test n’avait pas d’accès réseau ; avec l’accès réseau, le retour au QR et les autres parcours ont réussi. La revue visuelle révèle encore une case à cocher surdimensionnée dans l’onglet QR du carnet ; sa correction demanderait un nouveau commit et une nouvelle Preview. Les scans physiques par téléphone ne sont pas vérifiés.

## Phase 1.4 — QR codes côté visiteur

La nouvelle [Preview QR](https://memorial-14pqgtrel-mohcineboutahiris-projects.vercel.app/#/) est `READY` sur Vercel (`dpl_Boiv6i4mJ3V5MN4yHwFbFNfRfruN`, commit fonctionnel `23456be`, cible Preview). La production reste sur `https://memorial-indol.vercel.app` et n’a pas été modifiée.

`fetchEnquete` lit maintenant le code actif depuis la relation `qr_codes` de chaque étape publiée. Le visiteur voit ce QR dans le panneau d’informations, y compris si le dossier reste verrouillé. La modale l’agrandit et affiche son URL ; le carnet superposé possède un sixième onglet « QR codes ». Les actions « Ouvrir l’étape » demeurent désactivées tant que la progression ne l’autorise pas. La route `/#/e/:qr` retrouve l’enquête associée au code, sans assimiler le code à l’identifiant public de l’étape. Les cinq lignes pilotes Supabase associent actuellement 101–105 aux cinq étapes publiées de l’enquête 1. Les autres QR de données brouillon ne sont pas proposés au public.

Les QR définitifs continuent d’encoder `https://memorial-indol.vercel.app/#/e/101` à `/105`. Sur une Preview Vercel, l’onglet du carnet propose le mode explicite « QR temporaires vers cette Preview » ; l’image générée encode alors l’origine Preview exacte et `?qrPreview=1`. Les fichiers imprimables de `public/qr-codes/` ne changent pas. [Démonstration directe du QR Preview 101](https://memorial-14pqgtrel-mohcineboutahiris-projects.vercel.app/#/e/101?qrPreview=1) : sans session, connexion puis retour à l’étape 1.

Vérifications effectuées : décodage automatisé des cinq images affichées dans les panneaux et modales vers les URL stables ; cinq exports historiques décodés et téléchargés ; 2 tests de nouvelle interface locale réussis, 3 sur la Preview réelle réussis ; ouverture du QR Preview décodé dans un navigateur sans session puis connexion et retour à l’étape 1 ; 8 tests d’intégration visiteur réussis ; 7 tests API réussis ; test RLS de refus des accès administrateur réussi ; TypeScript, build et contrôle des secrets réussis. Une capture du [panneau mobile](docs/visiteur/captures/phase14-panneau-qr-mobile.png), du [carnet mobile avec étapes verrouillées](docs/visiteur/captures/phase14-carnet-qr-mobile.png) et du [carnet ordinateur](docs/visiteur/captures/phase14-carnet-qr-ordinateur.png) accompagne la revue. Le compte de test était initialement à 0/5 lors des captures, puis la suite l’a fait progresser jusqu’à la fresque ; aucun compte personnel n’a été réinitialisé. Le scan physique par téléphone et un second compte de test distinct déjà terminé restent à vérifier manuellement. Google et SMTP réels n’ont pas été rejoués dans cette phase.

## État livré

Branche : `maquette/parcours-visiteur`. Point de restauration de la maquette : `905ca32`. Intégration fonctionnelle : `9fee8b1`. Base administrative conservée : `f1db4bd` sur `refonte/administration`, sans fusion supplémentaire. En local : `http://localhost:5176/#/`. La production `https://memorial-indol.vercel.app` n’est pas modifiée.

Preview Vercel : [ouvrir la version visiteur](https://memorial-jytiu5aip-mohcineboutahiris-projects.vercel.app/#/). Déploiement `dpl_7Y5WBUSceeKN7azkTVtw7DU7G9uH` du commit `016c7e4` sur `maquette/parcours-visiteur`, état `READY`, cible Preview (`target: null`). L’accueil répond HTTP 200. La branche a été poussée sur `MohcineBoutahiri/Memorial` après autorisation explicite dans le fil. Le projet Vercel a `git.deploymentEnabled=false` : la Preview a été créée manuellement. La production `memorial-indol.vercel.app` n’a pas été modifiée.

## Architecture et données réelles

- `VisitorLandingView.vue` reprend la landing de la maquette. La liste des cinq étapes provient de l’enquête publiée `public_id=1` via `fetchEnquete`. Le bouton « Découvrir » dirige selon la session.
- `VisitorLoginView.vue` réutilise `services/auth.ts` : e-mail, inscription, confirmation, récupération, Google PKCE, session persistante. Le rôle vient de `public.profiles`. Un administrateur sans destination précise rejoint `/admin` ; un QR demandé reste prioritaire. Les destinations internes sont filtrées par `safeDestination`.
- `VisitorJourneyView.vue` garde un seul `FortScene` pendant les changements d’étape et de caméra. Elle affiche les étapes, lieux, coordonnées, questions, réponses, indices et documents publiés chargés par `services/api.ts`. Les archives Storage utilisent les URL signées existantes. Aucun contenu pilote JSON ni compte « Camille » n’est utilisé sur les routes réelles.
- La maquette autonome reste accessible sous `/#/maquette/…` avec ses tests et son stockage de démonstration isolé. Le front réel n’en lit ni l’identité ni les réponses.
- `stores/progress.ts` synchronise, par utilisateur et par enquête, les étapes ouvertes et terminées, les réponses, notes, documents consultés, archives gardées et indices collectés. La migration `20261214120000_visitor_carnet_collections.sql` étend la fonction RPC existante sans supprimer les anciens champs. Elle a été appliquée au projet Supabase `tknqwqrweynpzmifgyzd`. Les données invitées d’un appareil ne sont plus fusionnées automatiquement avec un autre compte.
- La fenêtre Profil modifie uniquement prénom et nom. L’e-mail est en lecture seule ; sa modification exige un circuit de confirmation séparé. Le rôle n’est pas éditable. L’avatar Google HTTPS est affiché lorsqu’il existe.
- Le Carnet reste dans une fenêtre au-dessus de la scène, avec cinq onglets. « Revoir l’étape » ferme la fenêtre et déplace la caméra sans réinitialiser la progression.
- La fresque 3D présente les archives réellement ouvertes et les résumés des étapes. La ligne rouge représente le chemin narratif ; aucune relation historique non documentée n’est attribuée aux personnes. Aucun document audio n’est publié dans l’enquête pilote actuelle, donc aucun lecteur audio fictif n’est affiché. La vue 2D reste accessible sans WebGL.

## QR et sécurité

Les destinations imprimées `/#/e/101` à `/#/e/105` sont inchangées. Sans session, le routeur conserve la destination dans `redirect`. Après connexion, `fetchEtape` vérifie le QR actif et la publication de l’enquête et de l’étape. Une étape prématurée reste visible comme repère verrouillé ; elle ne livre pas le dossier. Les QR inconnus et enquêtes absentes affichent une erreur, sans contenu brouillon.

Contrôle distant : l’enquête `public_id=1` a cinq étapes publiées. RLS est active sur `profiles`, `enquetes`, `etapes`, `archives`, `qr_codes` et `visitor_progress`. La fonction de fusion du carnet est exécutable par `authenticated`, refusée à `anon`. Les écritures du carnet appartiennent à `auth.uid()` ; les mises à jour de `profiles` sont limitées aux colonnes prénom et nom. Le test navigateur a confirmé la redirection du rôle administrateur. Les données de test réelles montrent au moins un compte avec documents consultés, archives conservées et indices dans `visitor_progress` après synchronisation.

## Captures

- [Accueil réel, ordinateur](docs/visiteur/captures/phase13-accueil-ordinateur.png)
- [Étape réelle, ordinateur](docs/visiteur/captures/phase13-etape-reelle-ordinateur.png)
- [Étape réelle, smartphone](docs/visiteur/captures/phase13-etape-reelle-smartphone.png)
- [Fresque avec cinq archives consultées](docs/visiteur/captures/phase13-fresque-reelle-ordinateur.png)
- [Repli 2D, smartphone](docs/visiteur/captures/phase13-repli2d-smartphone.png)

Les captures de la maquette avant intégration restent dans `docs/visiteur/captures/phase12-*`.

## Vérifications réellement effectuées

| Contrôle | Résultat |
|---|---|
| `npm.cmd run build` (TypeScript et Vite) | Réussi ; avertissement non bloquant sur le bloc Three.js de 649 ko |
| `npm.cmd test` (API historique Express) | 7 réussis, 0 échec |
| Tests navigateur publics et intégration réelle | 11 réussis, 3 ignorés (Google réel, e-mail réel et récupération par lien, nécessitant l’interaction externe) |
| Parcours Supabase des cinq QR, fresque, archives et indices | Réussi avec compte de test confirmé ; reprise après actualisation |
| Profil, déconnexion, refus visiteur sur l’administration, rôle administrateur | Réussis en navigateur contre Supabase |
| Synchronisation des notes et archives dans une autre session | Réussie avec compte de test confirmé |
| Repli 2D à 390 × 844 | Réussi, sans débordement horizontal |
| Auth, callback QR, PKCE intercepté, exports QR | 10 réussis ; le consentement Google réel n’est pas simulé comme un succès |
| Administration existante, section QR et navigation à 390 × 844 | 2 réussis, sans mutation de contenu |
| Scan du build et fichiers d’environnement | 65 fichiers contrôlés, aucune valeur privée détectée |

Les tests Google OAuth et SMTP de bout en bout n’ont pas été rejoués dans cette phase avec un consentement et un e-mail réels. Le démarrage PKCE et la conservation du QR au callback ont été vérifiés. Les tests Node `security.test.mjs` et `admin-directory.test.mjs` ne sont pas inclus dans le bilan vert : lancés d’abord sans variables d’environnement, quatre cas ont échoué sur « supabaseUrl is required ». Leur relance complète créerait aussi des contenus techniques en brouillon ; la lecture distante des politiques RLS et les tests navigateur couvrent ici le périmètre visiteur sans ces écritures.

## Points restant à vérifier après Preview

- Tester Google et la confirmation e-mail sur l’URL Preview exacte. Les redirections Supabase doivent inclure cette origine sans wildcard élargi ; la configuration OAuth et SMTP de production reste intacte.
- Vérifier visuellement la Preview distante sur ordinateur et smartphone. Les URL signées des archives expirent après 60 secondes ; une visite prolongée peut demander un rechargement du dossier pour renouveler les images.
- Le modèle publié ne fournit pas de fichier audio ni de table de relations historiques attestées. Ces éléments restent absents de l’interface plutôt que simulés.
- Les tests de la maquette peuvent régénérer les captures `phase12-*` ; les versions validées sont conservées dans le commit `905ca32`.
