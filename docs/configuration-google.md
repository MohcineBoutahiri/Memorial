# Configuration Google OAuth de Memorial

Le front conserve le flux **PKCE Supabase Auth** existant. Les identifiants Google
sont configurés chez Supabase, jamais dans Vue ni dans Vercel. Le fichier privé
centralise les valeurs ; il ne configure pas Google Cloud à lui seul.

Le Client Secret reste strictement côté gestion/Supabase. Le Client ID est un
identifiant public du protocole : Supabase le transmet normalement à Google dans
l’URL d’autorisation visible du navigateur. Il n’est pas injecté dans le bundle
Vue ni dans la requête initiale du front vers Supabase. Masquer le Client ID jusque
dans l’URL Google serait incompatible avec le fonctionnement normal d’OAuth.

## Fichier privé

`D:\paris8\Pr.khldoun\j-memorial\traces-de-la-memoire\.env.local`

```dotenv
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_ORIGIN_PROD=https://memorial-indol.vercel.app
GOOGLE_ORIGIN_LOCAL=http://localhost:5176
GOOGLE_CALLBACK_URL=https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback
SUPABASE_AUTH_PREVIEW_URLS=https://memorial-kfoqrwm6x-mohcineboutahiris-projects.vercel.app
```

Renseigner les deux premières lignes avec les valeurs du **même client Web Google**.
Le terminal prime sur `.env.local`, qui prime sur `.env`. Pour les deux identifiants
Google seulement, un champ vide de `.env.local` laisse utiliser la valeur renseignée
de `.env`. Les variables Supabase existantes et les identifiants saisis dans `.env`
sont conservés sans modification. Vérifier que les deux valeurs correspondent au même client.
Ne pas définir de variable `VITE_GOOGLE_*` ni ajouter les identifiants à Vercel.
Les fichiers privés `.env` et `.env.*` sont ignorés par Git ; seul `.env.example`
est versionné, sans secrets.

Les Preview sont facultatifs : origines exactes réellement utilisées, séparées
par des virgules. Une valeur vide ne déclare aucun Preview. Les wildcard de domaine
et les autres projets sont refusés. **La liste distante des redirections sera
remplacée par celle affichée dans le dry-run** : vérifier les Preview avant application.

## Client Google Cloud existant

Ouvrir https://console.cloud.google.com/auth/clients dans le projet Google Memorial.
Sélectionner le client de type **Application Web** et renseigner :

| Paramètre | Valeur exacte |
|---|---|
| Origine JavaScript production | `https://memorial-indol.vercel.app` |
| Origine JavaScript locale | `http://localhost:5176` |
| URI de redirection autorisé | `https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback` |

Les origines sont sans chemin et sans barre finale. Ne pas ajouter de fragment
Vue au callback : Supabase reçoit le retour Google, puis redirige vers le front.
Le script ne modifie pas Google Cloud.

Dans **Google Auth Platform → Branding**, renseigner « Les Traces de la Mémoire »,
le contact développeur et l’adresse d’assistance. Utiliser uniquement des liens
d’accueil, de confidentialité et de conditions réellement publiés. Dans **Audience**,
choisir External pour des visiteurs hors organisation. Conserver **Testing** pendant
les essais et ajouter les comptes Google autorisés dans **Test users**. Dans
**Data Access**, limiter les informations à `openid`, `email`, `profile`.
Avant ouverture à tous, passer en production selon les exigences affichées par
Google et effectuer les vérifications de domaine/branding éventuellement demandées.
Ne pas contourner le consentement ni les restrictions des comptes de test.

## Commandes PowerShell après saisie des identifiants

Depuis la racine du projet :

```powershell
npx.cmd --yes supabase@3.6.0 login
npm.cmd run auth:configure -- --dry-run
npm.cmd run auth:configure -- --check
npm.cmd run auth:configure -- --apply
```

Sur l’offre gratuite actuelle utilisant l’envoi intégré, Supabase refuse la
modification des modèles avec `entitlement_required`. Pour appliquer Google et les
URL sans changer le SMTP ni souscrire une offre :

```powershell
npm.cmd run auth:configure -- --dry-run --without-email-templates
npm.cmd run auth:configure -- --check --without-email-templates
npm.cmd run auth:configure -- --apply --without-email-templates
```

Cette option exclut explicitement tout réglage e-mail. Les cinq modèles restent
préparés localement. Leur installation attend un SMTP personnalisé autorisé et
configuré, ou une offre compatible ; aucune souscription n’est réalisée par le script.

Utiliser un compte CLI autorisé sur `tknqwqrweynpzmifgyzd`, avec lecture/écriture
de la configuration Auth. Ne pas transmettre le jeton CLI ni les secrets Google.

| Mode | Comportement |
|---|---|
| Aucun argument / `--dry-run` | Lecture locale, valeurs Google masquées, aucune CLI ni requête distante |
| `--check` | Validation CLI et comparaison distante, aucune écriture |
| `--apply` | Validation, comparaison, application explicite puis contrôle de concordance |

La CLI officielle est épinglée à **3.6.0**, appelée via `npm exec` sans shell.
Le script génère un répertoire temporaire avec une configuration Auth partielle
et les cinq HTML. Les identifiants y sont référencés par `env(...)` ; leurs valeurs
restent dans l’environnement du processus enfant. Les sorties brutes CLI, pouvant
contenir des secrets dans un diff, sont drainées sans être imprimées ni enregistrées
par le script. Le répertoire est nettoyé même en cas de refus. Seul Memorial est ciblé,
indépendamment du projet lié dans la CLI.

La configuration active Google, renseigne son client et son callback, applique
les cinq modèles français et fixe :

```text
Site URL : https://memorial-indol.vercel.app
Redirect URLs :
https://memorial-indol.vercel.app/**
http://localhost:5173/**
http://localhost:5176/**
http://127.0.0.1:5176/**
+ chaque origine Preview explicitement déclarée, suivie de /**
```

SMTP, quotas, confirmations e-mail, autres fournisseurs, utilisateurs, rôles,
base, Storage et Vercel ne figurent pas dans les propriétés modifiées. La CLI 3.6.0
laisse les propriétés omises inchangées. Les modèles invitation, changement d’adresse
et lien magique n’ajoutent pas ces parcours à l’interface. Le `supabase/config.toml`
existant reste la référence de la préparation précédente ; utiliser ce script
pour centraliser les valeurs Google dans les fichiers privés.

Un refus CLI empêche le push. Une erreur pendant le push peut laisser une application
partielle : le script ne prétend alors pas avoir réussi. Inspecter le seul projet
Memorial et reprendre avec `--check`. Sans accès distant, les modèles restent locaux
et Google n’est pas déclaré activé.

## Vérification après application

Recharger https://memorial-indol.vercel.app/#/connexion : le bouton Google doit être
actif. Depuis une destination QR demandée, choisir Google et consentir avec un compte
de test autorisé. Vérifier retour via Supabase, échange PKCE, fragment du parcours,
profil, session après actualisation et déconnexion. Les étapes 102 à 105 respectent
toujours la progression. Un nouveau profil doit recevoir le rôle `visiteur`.

```powershell
npm.cmd run test:auth-config
npm.cmd run build
$env:BASE_URL='https://memorial-indol.vercel.app'
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test tests/auth-admin.spec.ts tests/callback-qr.spec.ts tests/oauth-start.spec.ts tests/production.spec.ts
```

Le test `oauth-start` **simule le réseau** pour vérifier le départ PKCE et la
destination QR. Il ne valide ni le client Cloud, ni un consentement, ni une connexion
Google réelle. Les tests e-mail utilisent uniquement les comptes dédiés.

Références : [Google avec Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google),
[configuration CLI et variables privées](https://supabase.com/docs/guides/local-development/cli/config),
[modèles Auth](https://supabase.com/docs/guides/auth/auth-email-templates).
