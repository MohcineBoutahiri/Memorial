# Authentification Supabase — état au 13 décembre 2026

Le front Vue utilise Supabase Auth et PostgreSQL. L’ancien serveur Express / Better Auth / SQLite est conservé pour restauration, mais n’intervient plus dans cette version du front ni dans son hébergement statique.

## Démarrer

Node.js 22.13 ou supérieur :

```powershell
npm.cmd ci
Copy-Item .env.example .env
# Renseigner les variables publiques Supabase dans .env
npm.cmd run dev
```

Ne pas écraser un `.env` existant. Variables :

- `VITE_SUPABASE_URL` : URL du projet Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY` : clé publiable destinée au navigateur.
- `VITE_PUBLIC_SITE_URL` : origine HTTPS stable destinée aux QR de production.

Aucun secret, clé `service_role`, mot de passe de base ou secret Google dans une variable `VITE_`. Les secrets Google et SMTP se configurent uniquement dans Supabase. GitHub Pages et Vercel servent le front statique ; Supabase héberge Auth, la base, les règles RLS et Storage. Express n’est pas requis pour cette version.

## Accès

| Ressource | Sans session | Visiteur connecté | Administrateur |
|---|---|---|---|
| Accueil, scène 3D, enquête publiée, étapes, fresque, QR | Public | Public | Public |
| Profil | Connexion requise | Son propre profil | Son propre profil |
| Carnet | Local sur l’appareil | Local + synchronisation privée | Son propre carnet |
| Administration et brouillons | Refusé | Refusé | Autorisé |
| Changement de rôle | Refusé | Refusé | Compte confirmé, autre que soi |

Le modèle de ce lot comporte `visiteur` et `admin`. `AuthUser.isAdmin` est dérivé de `profiles.role` en base. Les rôles éditeur/validateur ne sont pas implémentés. Les métadonnées fournies à l’inscription ne donnent aucun droit.

Les gardes Vue accompagnent les contrôles RLS et RPC en base : masquer un bouton ne constitue pas un contrôle d’autorisation. Les opérations sensibles vérifient le rôle actuel et la présence du `session_id` dans `auth.sessions`. Le profil ne permet de modifier que le prénom et le nom ; rôle, e-mail et date de création ne sont pas modifiables par ce chemin.

## E-mail, Google et retour de connexion

Inscription : prénom, nom, e-mail et mot de passe de 12 à 128 caractères dans le formulaire. Supabase conserve le hachage du mot de passe, jamais sa valeur en clair. La confirmation d’adresse est activée. Sans session retournée après inscription, l’écran demande de consulter sa messagerie et ne prétend pas que la connexion a réussi.

Les liens de confirmation, de récupération et Google passent par le callback PKCE avant le montage de Vue Router. La destination interne demandée est conservée dans le callback et dans le stockage de session. Les destinations externes et les boucles vers la connexion sont refusées. Un retour vers un QR conserve sa cible et applique les règles normales de progression : aucune étape précédente n’est sautée.

Dans Supabase → Authentication → URL Configuration, définir le Site URL sur le domaine final et autoriser explicitement les retours des origines utilisées (développement, Preview et production). Ne pas autoriser globalement tous les domaines Vercel. Le callback applicatif est de la forme `https://domaine/?next=%2Fe%2F101` ; le fragment Vue est reconstruit après échange du code.

Pour Google, créer un client Web dans Google Cloud et enregistrer :

```text
https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback
```

Configurer les identifiants dans Supabase → Authentication → Sign In / Providers → Google. Le bouton reste désactivé avec une explication tant que Supabase annonce Google désactivé. Les prénoms et noms Google sont repris lorsqu’ils sont fournis ; un profil incomplet peut être complété.

Configurer un SMTP adapté dans Supabase avant ouverture publique des inscriptions et tester réception, confirmation et récupération avec une vraie boîte autorisée. Ces flux de messagerie et Google ne sont pas déclarés validés sans essai réel.

## Sessions et carnet

Supabase gère la session et son renouvellement. Dans cette SPA, les jetons de session sont persistés par supabase-js dans le stockage du navigateur : protéger l’origine contre les injections de script et ne pas partager le profil navigateur. La déconnexion appelle Supabase Auth avec `scope: local`, puis revient à l’accueil ; elle ferme cette session et conserve les autres appareils connectés.

Le menu affiche le prénom, s’ouvre au clic ou avec Flèche bas, respecte Tab et se ferme avec Échap en rendant le focus au bouton. Le profil affiche prénom, nom, e-mail et date de création.

Le carnet local historique est préservé. Les comptes ont des copies locales distinctes. Les progressions synchronisées sont limitées à leur propriétaire par RLS ; les notes concurrentes sont conservées sous deux versions. Une panne réseau laisse la copie locale et une commande de nouvelle tentative. La visite reste publique et peut continuer sans compte.

## Administrateur initial

Créer d’abord un vrai compte et confirmer son adresse. Dans le SQL Editor Supabase, après vérification de son identité, attribuer le premier rôle :

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'adresse-verifiee@exemple.fr'
    and email_confirmed_at is not null
);
```

Ne pas utiliser les comptes techniques de test comme comptes humains. L’ancien utilisateur dans `public.utilisateurs` ne devient pas automatiquement un compte Supabase Auth. Après le premier administrateur, l’interface utilise la RPC protégée `admin_set_role`.

## Tests réellement exécutables

```powershell
npm.cmd run build
# Front lancé sur le port attendu par playwright.config.ts (5176 par défaut)
npm.cmd run test:e2e -- tests/public.spec.ts
# .env.test ignoré par Git : E2E_VISITOR_EMAIL/PASSWORD, E2E_ADMIN_EMAIL/PASSWORD
node --env-file=.env.test node_modules/@playwright/test/cli.js test tests/auth-admin.spec.ts
node --env-file=.env --env-file=.env.test --test tests/security.test.mjs
```

Les comptes doivent être des fixtures dédiées et confirmées. Les tests administrateur créent un contenu synthétique puis le remettent en brouillon. Les tests n’envoient aucun vrai e-mail et ne simulent pas une réussite Google. Les traces navigateur contiennent des données de test : elles sont ignorées par Git. `npm test` conserve les tests du backend historique ; leur succès ne valide pas Supabase.

Les migrations additives sont dans `supabase/migrations`. Ne pas réappliquer les migrations déjà enregistrées sur le projet existant. Les anciennes tables sont préservées, leur accès API public est retiré. La fonction de changement de rôle utilise volontairement des privilèges élevés, un `search_path` vide et une vérification serveur d’administrateur ; elle est interdite au rôle anonyme. La protection Supabase contre les mots de passe compromis reste à activer dans le tableau de bord.

## Livraison distante — mise à jour

Le site public est disponible sur `https://memorial-indol.vercel.app`, avec connexion `/#/connexion`, profil `/#/profil` et administration protégée `/#/admin`. Le rapport de livraison fait foi pour le commit déployé et les résultats des campagnes distantes.

La boîte Gmail connectée a réellement reçu les messages Supabase « Confirm your email address » et « Reset your password ». Le compte a été confirmé par son vrai lien ; connexion, profil automatique, retour QR, actualisation de session et déconnexion ont ensuite réussi en production. La nouvelle demande de récupération après correction du callback a été refusée par la limite 429 du service d’envoi intégré. La modification effective du mot de passe via ce flux reste à tester après configuration SMTP ou renouvellement du quota. Un vrai lien de récupération déjà utilisé est refusé avec un message lisible.

Le vrai essai a permis de corriger un défaut : Vue Router était créé avant la reconstruction du fragment PKCE. Il est maintenant importé après `initializeAuth()`. Les erreurs et annulations sont testées sans simuler une connexion Google réussie.

Les modèles français dans `supabase/templates` sont prêts à appliquer, mais n’ont pas remplacé les modèles distants faute d’accès de configuration Auth. Google reste désactivé. Les manipulations nécessaires figurent dans `docs/CONFIGURATION_AUTH_A_TERMINER.md`.

La policy restrictive Storage historique a été remplacée atomiquement par `memorial_medias_path_guard`, limité aux chemins `memorial/` du bucket Memorial. Les autres policies exigent toujours un administrateur avec session pour écrire et un contenu publié pour lire. Import, lecture privée refusée, publication et retrait ont été vérifiés avec une image QR synthétique. Un lien signé déjà émis peut rester utilisable pendant sa durée de validité (60 secondes).
