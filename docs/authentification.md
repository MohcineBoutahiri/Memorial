# Authentification — lot local à revoir

L’accueil et la scène 3D restent accessibles sans compte. L’ouverture de l’enquête,
de ses étapes, de la fresque ou d’un QR exige désormais une session.
Les écrans de compte sont accessibles à `http://localhost:5173/#/connexion`,
`/#/profil` (ancien lien `/#/compte` conservé) et `/#/admin`.
Ce lot met en place des comptes standards et administrateurs (`isAdmin`), sans
outils d’édition ni distinction éditeur/validateur pour le moment.

## Installation locale

Node.js **22.13 ou supérieur** est nécessaire (`node:sqlite` et lecture du fichier `.env`).
Utiliser de préférence une version LTS maintenue. Sous PowerShell, utiliser `npm.cmd`
si la politique locale bloque `npm.ps1`.

```powershell
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Copier la valeur générée dans `BETTER_AUTH_SECRET` dans `.env`. Ne pas partager
cette valeur. Puis :

```powershell
npm.cmd run auth:migrate
npm.cmd run api
# Dans un autre terminal :
npm.cmd run dev
```

Utiliser `localhost` pour les deux services, conformément aux URL de `.env.example`.
Vite relaie `/api` vers Express. `VITE_API_URL` concerne seulement les données de
visite et peut rester absent : les formulaires de compte utilisent `/api` séparément.
`VITE_AUTH_API_URL` est une surcharge facultative de l’origine de l’API de compte ;
la laisser absente pour le proxy local et pour un hébergement sur la même origine.

Les migrations explicites créent les tables Better Auth `user`, `account`,
`session`, `verification` et `rateLimit`. Relancer `auth:migrate` après une évolution
de schéma. La base SQLite est dans `server/data/auth.sqlite`, exclue de Git.
Ne pas placer cette base dans `public/` ou `dist/`.

## Comptes et permissions

- **E-mail** : prénom, nom, adresse e-mail et mot de passe de 12 à 128 caractères. Better Auth
  stocke un hachage **scrypt salé** dans `account.password`, jamais le mot de passe en clair.
- **Google** : identité OAuth vérifiée par Better Auth ; aucun mot de passe local
  n’est créé pour un compte Google seul. Les champs `given_name` et `family_name`
  alimentent le prénom et le nom du profil.
- La migration `auth:migrate` ajoute `firstName` et `lastName` aux comptes existants,
  sans changer leur nom affiché, leurs mots de passe, leurs droits ou leurs sessions.
  Un ancien compte peut compléter son identité dans « Mon profil » ; aucun découpage
  automatique d’un nom affiché n’est effectué.
- `user.createdAt` est attribué par le serveur. `user.isAdmin` vaut `false` par défaut
  et ne peut pas être défini par inscription, modification du profil ou profil Google.
- Les comptes e-mail et Google ne sont pas automatiquement fusionnés sur la seule
  égalité d’adresse. Un compte e-mail existant doit continuer à utiliser son mode de connexion.
- Les comptes standards peuvent consulter leur propre compte, pas l’administration.

Pour autoriser un compte déjà créé, depuis le serveur uniquement :

```powershell
npm.cmd run auth:admin -- personne@exemple.fr
# Retrait du droit :
npm.cmd run auth:admin -- personne@exemple.fr --revoke
```

Ces commandes révoquent toutes les sessions du compte ; une reconnexion est nécessaire.
Aucun formulaire ou endpoint public ne permet de changer `isAdmin`.
Ne pas attribuer ce droit à une adresse dont l’identité n’a pas été vérifiée par l’équipe.

## Google OAuth

Créer un client OAuth Google de type **application Web**, configurer son écran de
consentement et les comptes de test si nécessaire. Définir côté serveur :

```dotenv
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Enregistrer exactement cette URI de redirection dans Google Cloud :
`http://localhost:3000/api/auth/callback/google`.
Le retour applicatif retrouve la destination demandée (par exemple `/#/e/103`),
ou `http://localhost:5173/#/profil` en l’absence de destination.
Sans les deux identifiants, le bouton Google reste désactivé avec une explication.
En production, remplacer l’origine par celle de l’API HTTPS.

## Sessions et contrôles

Better Auth gère les cookies HttpOnly/SameSite, la protection des origines, le flux
OAuth avec état et PKCE, le hachage et la limitation des tentatives. Les sessions
durent huit heures, sont conservées en base et révoquées à la déconnexion.
Le cache de session dans le cookie est désactivé : le serveur relit les droits en base.
Le navigateur ne conserve aucun jeton dans localStorage. Le carnet visiteur demeure indépendant.

## Entrées de visite et retour après connexion

« Commencer l’enquête » et « Reprendre l’enquête » ouvrent directement le parcours
si la session est active. Sinon, le routeur ouvre `/#/connexion?redirect=…` avec trois
choix : Google, e-mail, création de compte. Les liens directs passent par le même
contrôle avant le montage de la vue ; un QR ne débloque donc aucune étape avant connexion.
Le paramètre `redirect` n’accepte que les destinations internes prévues et exclut
les URL externes ainsi que les boucles vers la connexion.

Les connexions e-mail, inscriptions et retours Google reprennent cette destination.
Le retour d’erreur Google la conserve également. Les règles de progression restent
inchangées : un QR vers une étape ultérieure ne permet pas de sauter la précédente.
Le menu de compte affiche le prénom, ou le nom affiché pour un compte ancien encore
incomplet. Il se ferme avec Échap, un clic extérieur ou la sortie du focus ; Tab suit
l’ordre normal des liens et boutons et Flèche bas ouvre le menu sur « Mon profil ».
La déconnexion passe par `/api/auth/sign-out`, puis retourne à l’accueil sans effacer
le carnet ni la progression. Le profil prépare une section de suivi futur ; aucune
synchronisation de la progression n’est ajoutée dans ce lot.

Le contrôle de session porte ici sur les écrans du parcours. Les données de démonstration
et les archives déjà embarquées dans le front restent publiques ; ce contrôle n’est
pas une protection de documents confidentiels.

| Route | Accès |
|---|---|
| `GET /api/auth/config` | Public, indique seulement la disponibilité de Google |
| `/api/auth/*` | Endpoints standards Better Auth d’inscription, connexion, session, déconnexion et OAuth |
| `GET /api/me` | Session requise ; données du compte courant |
| `/api/admin/*` | Session et `isAdmin=true` requis pour toutes les méthodes |
| `GET /api/admin/status` | Vérifie l’accès administrateur, sans action éditoriale |
| Routes de visite `/api/enquetes`, `/api/etapes`, `/api/lieux` | Publiques |

Une absence de session renvoie **401**, un compte standard sur l’administration
renvoie **403**. Les gardes Vue accompagnent ces contrôles serveur. CORS avec cookies
est limité à l’origine du front. Le serveur écrase le champ IP utilisé pour la
limitation, empêchant un client de contourner celle-ci avec un en-tête forgé.

## Vérifications

```powershell
npm.cmd test
npm.cmd run build
```

Les tests utilisent des bases en mémoire et des secrets aléatoires éphémères.
Ils couvrent le hachage, la connexion/déconnexion, les sessions expirées ou falsifiées,
les accès 401/403/200, l’impossibilité de s’attribuer `isAdmin`, les origines et
redirections externes refusées, la limitation des tentatives et l’amorce Google.
Ils ne remplacent pas un essai Google réel avec les identifiants du projet.

## Avant hébergement

GitHub Pages ne peut exécuter ni Express ni une base de comptes. Le workflow Pages
reste manuel avec publication désactivée par défaut ; ce lot ne déploie rien.

Pour une première installation, héberger Express et le front d’administration sur
la **même origine HTTPS** : construire `dist/`, définir `SERVE_FRONTEND=true`,
`NODE_ENV=production`, `BETTER_AUTH_URL` et `FRONTEND_URL` sur cette origine. Conserver
les secrets dans l’environnement serveur. Aucun secret ne doit porter le préfixe
`VITE_`, dont les valeurs sont embarquées dans le JavaScript public.

SQLite convient à la revue locale et à un serveur unique disposant d’un **volume
persistant privé**, avec sauvegardes. Avant un hébergement éphémère ou plusieurs
instances, choisir un PostgreSQL persistant et adapter connexion et migrations ;
aucune infrastructure ni migration PostgreSQL n’est provisionnée dans ce lot.
Derrière un proxy, configurer uniquement les proxys de confiance connus pour
obtenir l’adresse client réelle ; sinon la limite reste sûre mais partagée par
les utilisateurs du même proxy. Ne jamais activer aveuglément `trust proxy=true`.

L’envoi de mails de vérification et de réinitialisation de mot de passe n’est pas
configuré dans ce lot local. Il faut le prévoir avant l’ouverture publique des
inscriptions ; aucun texte de l’interface ne prétend qu’un mail est envoyé.
