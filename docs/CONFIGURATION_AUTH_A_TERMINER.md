# Réglages Auth restant à appliquer dans Supabase

Le connecteur MCP disponible contrôle PostgreSQL mais n’expose pas les réglages Auth. La CLI n’est pas encore authentifiée. Ne pas transmettre de secret dans le chat.

## URL Configuration

Dans https://supabase.com/dashboard/project/tknqwqrweynpzmifgyzd/auth/url-configuration :

- Site URL : `https://memorial-indol.vercel.app`.
- Ajouter `https://memorial-indol.vercel.app/**` aux Redirect URLs.
- Ajouter `http://localhost:5173/**`, `http://localhost:5176/**` et `http://127.0.0.1:5176/**` pour le développement.
- Ajouter l’origine exacte du Preview indiqué dans le rapport, suivie de `/**`.
- Garder les éventuelles autres entrées utiles ; ne pas autoriser globalement `https://*.vercel.app/**`.

Au contrôle du 13 décembre 2026 : Site URL affiché `http://localhost:3000`, liste de redirections vide. Un lien de confirmation réel est néanmoins revenu vers localhost:5176 ; cela ne valide pas les retours sur le domaine public.

## Google

Dans Google Cloud, sélectionner le projet du client OAuth existant. Ouvrir Google Auth Platform → Clients (ou APIs & Services → Credentials), puis le client Web. Conserver ses identifiants s’ils sont valides et ajouter l’URI autorisée :

`https://tknqwqrweynpzmifgyzd.supabase.co/auth/v1/callback`

Configurer l’écran de consentement et les comptes de test si l’application est en mode test. Le retour Google doit aller vers Supabase, et non directement vers une route `/#/...`.

Dans Supabase → Authentication → Sign In / Providers → Google, renseigner le client existant et activer Google. Ne pas copier le secret dans Git, Vercel ou le front. Google était désactivé lors du contrôle ; aucun accès Google Cloud permettant d’inspecter le client n’a été obtenu.

## E-mails et modèles français

Dans Supabase → Authentication → Emails → SMTP Settings, configurer un fournisseur SMTP pour l’ouverture publique et vérifier son domaine expéditeur. Aucun SMTP personnalisé n’était actif lors du contrôle. Le service intégré a effectivement livré un message de confirmation et un message de récupération dans la boîte de test connectée, puis a répondu 429 à la nouvelle demande.

Dans Emails → Templates :

- Confirm signup : sujet « Confirmez votre adresse — Memorial », corps `supabase/templates/confirmation.html`.
- Reset password : sujet « Réinitialisez votre mot de passe — Memorial », corps `supabase/templates/recovery.html`.

Conserver `{{ .ConfirmationURL }}` et désactiver la réécriture automatique des liens de suivi du fournisseur si elle consomme ou modifie les liens à usage unique. Ces modèles sont préparés et versionnés ; ils ne sont pas déclarés appliqués sans accès de configuration.

Ouvrir les liens sur le même navigateur et la même origine que la demande PKCE. Après changement des paramètres, reprendre le vrai test de récupération ; le mot de passe du compte de test est uniquement dans `.env.mail-test` ignoré par Git. Aucun mot de passe humain existant n’a été modifié.

Pour donner l’accès de configuration à la CLI, exécuter `npx supabase login` dans votre propre terminal puis indiquer que la connexion est faite. Ne jamais coller le jeton ici.
