# Intégration de l’interface visiteur — phase 1.3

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
