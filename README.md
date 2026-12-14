# Les Traces de la Mémoire – prototype v1.0

Dépôt de travail : **Memorial**, https://github.com/MohcineBoutahiri/Memorial.
L’import conserve l’historique du prototype et le commit initial de Memorial.

Prototype visiteur de l’enquête pilote, construit avec la pile technique du dossier de conception :

| Couche | Outil |
|---|---|
| Interface | **Vue 3** + **TypeScript** (composants `.vue`, Composition API) |
| Outillage | **Vite** |
| Navigation | **Vue Router** (routes `/enquete/:id/etape/:ordre`, `/e/:etapeId` pour les QR codes) |
| État | **Pinia** ; progression et carnet isolés par compte dans `localStorage`, puis synchronisés dans `visitor_progress` sous RLS |
| Visite à la première personne | À chaque étape, la caméra vole jusqu’au lieu et se pose à hauteur de visiteur ; on regarde autour en glissant le doigt ou en bougeant le téléphone (gyroscope) |
| Tirages en 3D | Les photographies sont suspendues au fil rouge ; on les prend en main, on les fait tourner et on les **retourne pour lire le verso** (tampon Brassaï, annotations, numéros) |
| Ambiance | Lumière propre à chaque étape (aube, matin, ciel couvert, soir, nuit), poussière en suspension, rendu cinéma (halo, vignette, grain), son d’ambiance synthétisé en option |
| Immersion | Scène 3D plein écran en permanence ; contenus dans un panneau repliable (à droite sur ordinateur) ; tirages d’archives exposés sur des chevalets 3D autour de chaque punaise, agrandissables ; entrée cinématique par la porte du Fort |
| Expérience 3D | **Three.js** : tout le site se joue dans une scène 3D unique du Fort au crépuscule. La caméra se déplace à chaque navigation (accueil → vue d’ensemble → étape → fresque) et tourne avec le défilement ; punaises cliquables, fil rouge qui se déroule, rebonds à chaque action. Chargé à la demande, repli 2D automatique sans WebGL, mouvements coupés si « réduire les animations » est activé. |
| Carte | **Leaflet** en mode `CRS.Simple` : plan interne du Fort, sans GPS |
| Backend actuel | **Supabase** : Auth, PostgreSQL, RLS et Storage ; Express reste conserv? pour restauration |

## Lancer le projet

L’accueil reste public. L’enquête 3D, ses cinq étapes, la fresque et les cinq liens
QR demandent une session Supabase. Après connexion ou confirmation e-mail, la
destination QR initiale est retrouvée. Le profil s’ouvre dans une fenêtre au-dessus
de la scène ; le carnet est synchronisé par compte et protégé par RLS. Le rôle
`admin` ouvre directement l’administration depuis la connexion commune.

Node.js 22.13 ou supérieur :

```powershell
npm.cmd ci
# Copier .env.example en .env seulement si .env n’existe pas encore.
# Renseigner VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY.
npm.cmd run dev -- --host 127.0.0.1 --port 5176  # http://localhost:5176
npm.cmd run build     # TypeScript et build de production
```

Consulter [le guide d’authentification](docs/authentification.md) pour les comptes,
Google, la messagerie, les permissions et les tests. La base, Auth et Storage sont
hébergés par Supabase ; le front ne dépend plus du serveur Express local. Celui-ci
reste conservé avec ses tests pour restauration de la version historique.

### Préparer et appliquer Google OAuth

Renseigner `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans le fichier privé
`.env.local`, jamais dans Vue ou Vercel. Les variables Supabase de `.env` sont
conservées. Les origines et le callback sont centralisés dans ce même fichier.

```powershell
npx.cmd --yes supabase@3.6.0 login
npm.cmd run auth:configure -- --dry-run
npm.cmd run auth:configure -- --check
npm.cmd run auth:configure -- --apply
```

Le dry-run fonctionne sans accès distant et masque les identifiants. L’application
demande un compte CLI autorisé sur Memorial. Elle déclare uniquement Google, les
URL Auth et les cinq modèles français ; elle ne configure pas le SMTP ni Vercel.
Les origines et le consentement Google Cloud doivent être configurés manuellement.
Voir [les paramètres exacts, la sécurité et les tests](docs/configuration-google.md).

Avec l’offre gratuite et l’envoi Supabase intégré actuels, ajouter
`--without-email-templates` à chacune de ces trois commandes de configuration :
Google et les URL peuvent être appliqués, mais l’installation des modèles nécessite
un SMTP personnalisé ou une offre compatible. Le script ne souscrit aucune offre.

## Déploiement

Le projet Vercel dédié est `memorial` ; le domaine réservé est
`https://memorial-indol.vercel.app`. Le site est publié ; consulter
`RAPPORT_FINAL_MEMORIAL.md` pour les déploiements et les preuves. Configurer les variables publiques du front et les redirections Supabase
sur les origines réellement utilisées. Google et les e-mails doivent être testés
avec une vraie configuration avant validation de production.

Le workflow GitHub Pages reste manuel, avec `publish=false` par défaut. La
branche `maquette/parcours-visiteur` rassemble la maquette sauvegardée et son
intégration réelle. Voir [le rapport d’intégration visiteur](RAPPORT_INTEGRATION_VISITEUR.md)
pour les captures, vérifications et l’URL Preview. `vercel.json` désactive le
déploiement Git automatique ; une Preview doit être créée explicitement depuis
le commit de cette branche. La production n’est pas remplacée.

## Structure

```
src/
  data/enquete-pilote.json   # même forme que la réponse de GET /api/enquetes/:id
  types.ts                   # types alignés sur le diagramme de classes v1.1
  services/api.ts            # JSON local ou API selon VITE_API_URL
  stores/progress.ts         # progression (Pinia + localStorage)
  components/                # PlanMap (Leaflet), QuestionBlock, ArchiveSlot, ProgressRail
  views/                     # Accueil, Enquête (plan), Étape, Fresque, entrée QR
server/index.js              # API Express
```

## Direction artistique

Thème « dossier d’enquête » : papier, fiches, tampons, carnet manuscrit, plan à l’encre et fil rouge.
Polices embarquées (Fontsource, licence OFL) : Fraunces (titres), Inter (texte), Special Elite (machine à écrire), Caveat (écriture manuscrite).
Les illustrations (`src/illustrations/`) sont des créations SVG originales : elles ne représentent aucune personne réelle, ne sont pas des archives et sont toujours légendées « Illustration ».

## Disposition du Fort (1944)

La maquette 3D et le plan 2D (`src/three/layout.ts`) suivent le plan schématique d’août 1944 transmis par le
Mémorial national des femmes en résistance et en déportation : 4 bastions, bâtiment des détenus, cour grillagée
séparée en cour des femmes et cour des hommes, casemates de la garnison et des internés, Kommandantur, poste de garde,
miradors, route des camions et des cars. Les proportions sont indicatives et les emplacements des étapes restent à valider.

## Photographies d’archives

Les tirages de `public/archives/` (série de Brassaï prise à la Libération, planches de photographies du Fort, plan
schématique de 1944) proviennent du dossier partagé par le **Mémorial national des femmes en résistance et en déportation**,
qui en a autorisé l’utilisation pour le projet Paris 8. Les légendes reprennent uniquement les annotations au dos des
tirages ; les autres descriptions restent « à valider ». Conserver une trace écrite de l’autorisation et la mention de crédit
demandée par le Mémorial.

## Photographies

Les photos du Fort (vue actuelle, porte d’entrée, plaques commémoratives, carte postale ancienne) sont affichées directement depuis
**Wikimedia Commons**, avec un lien vers la page de chaque fichier. Commons n’accepte que des contenus sous licence libre
ou dans le domaine public, mais **l’auteur et la licence exacte de chaque image doivent être vérifiés et recopiés dans `src/data/`**
avant toute diffusion publique. Si une image ne charge pas, un cadre de remplacement s’affiche.

Aucune photo de résistante n’est intégrée : les portraits relèvent des archives (SHD, familles, associations) et nécessitent
une autorisation de diffusion. Les emplacements « pièce » de l’enquête sont prévus pour les recevoir.

## Règles du dossier respectées

- 5 étapes, déverrouillage par QR code ou mode manuel : le GPS n’est jamais obligatoire.
- Questions avec explication systématique, sans score ni blocage définitif.
- Chaque document affiche sa nature (archive, témoignage, reconstitution signalée), son statut et ses métadonnées (source, cote, droits).
- Aucun contenu historique inventé : les questions portent sur la méthode (critique des sources) ; les documents sont des emplacements à remplacer par des archives validées.

## Prochaines étapes

- Remplacer le plan schématique par le plan autorisé du Fort et positionner les points validés.
- L’administration utilise déjà Supabase/PostgreSQL ; l’API Express reste un chemin historique distinct.
- Étudier ultérieurement des rôles éditoriaux plus fins que les rôles actuels administrateur et visiteur.
- Internationalisation (vue-i18n) si l’extension européenne est retenue.

## Administration refondue

La branche `refonte/administration` prépare une Preview indépendante de la production.
Le [rapport de refonte](RAPPORT_REFONTE_ADMIN.md) décrit les rubriques disponibles,
les permissions, le design system, les captures et les vérifications réellement effectuées.
L’accès à `/#/admin` nécessite un compte administrateur autorisé côté Supabase.

Vérifications locales, avec les comptes de test dans les fichiers privés ignorés :

```powershell
npm.cmd run build
node --env-file=.env --env-file=.env.test --test tests/security.test.mjs tests/admin-directory.test.mjs
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test
node scripts/check-admin-release.mjs
```

Les tests éditoriaux créent des contenus techniques identifiables, conservés en brouillon.
Ne pas lancer les tests de sécurité en parallèle des tests navigateur utilisant les mêmes comptes.
La configuration Google OAuth, SMTP et les destinations des QR existants sont conservées.
