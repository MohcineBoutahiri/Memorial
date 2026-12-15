# Memorial — Interface administrative finale, phases 2 et 2.1

## État initial et périmètre

Le dépôt était propre sur `maquette/parcours-visiteur`, commit `a05739b`, contenant
`ec5d1c4` et les correctifs de validation serveur de la phase 1.6. `git fetch origin`
a confirmé l’égalité avec la branche distante. La branche `refonte/interface-finale`
a été créée à cet endroit, sans fusion, reset ni écrasement de modifications locales.

Les trois rapports administrateur/visiteur, le README, les migrations et les tests
existants ont été consultés. L’administration précédente est conservée comme base
fonctionnelle ; les anciennes branches restent des points de restauration.

## Référence graphique et design system

`references/image1.png` est l’unique image présente. Elle représente le parcours
visiteur, et non une administration. **La deuxième maquette administrative demandée
est absente**. Aucun fichier de référence supplémentaire n’a été inventé.
La composition suit donc les exigences écrites : navigation structurée, dashboard
avec indicateurs, inscriptions, publications, utilisateurs récents et accès rapides.

| Jeton | Couleur | Usage |
| --- | --- | --- |
| `--admin-green` | `#2f4f30` | Sidebar, actions principales |
| `--admin-secondary` | `#5b8a72` | Barres des inscriptions |
| `--admin-gold` | `#d9a441` | Rubrique active et repères graphiques |
| `--admin-ivory` | `#f4efe6` | Fond administratif |

Inter, surfaces claires, bordures sobres, rayons cohérents, pictogrammes Lucide et
focus visibles complètent ces variables. Les styles restent sous `.admin-shell`.
Skills appliqués : UI/UX Pro Max, Supabase, Supabase PostgreSQL Best Practices et
Vercel Deployments/Functions pour la préparation de la livraison. Aucun nouveau
framework frontend ou système d’authentification n’est introduit.

## Architecture

| Fichier | Responsabilité |
| --- | --- |
| `src/admin/navigation.ts` | Pilotage, gestion éditoriale, administration et compte |
| `src/components/admin/AdminLayout.vue` | Sidebar persistante, menu mobile, recherche globale, création et compte |
| `src/components/admin/AdminDashboard.vue` | Indicateurs et inscriptions réelles, publications, comptes récents, accès rapides |
| `src/components/admin/AdminDetails.vue` | Fiches utilisateur et enquête, onglets et édition des noms |
| `src/components/admin/AdminInsights.vue` | Résumés vérifiés, résultats par étape et export CSV agrégé |
| `src/components/admin/AdminAvatar.vue` | Photo et repli par initiales après erreur réseau |
| `src/components/admin/AdminInvite.vue` | Formulaire confirmé, accessible après contrôle du service serveur |
| `src/components/admin/AdminMediaThumb.vue` | Aperçus privés renouvelés et états d’erreur |
| `src/components/admin/AdminQrThumb.vue` | Images réelles des QR à partir de leur code enregistré |
| `src/services/admin.ts` | Accès Supabase et exports existants, comptes exacts, mode QR Preview |
| `src/views/AdminView.vue` | Recherche, filtres, pagination, formulaires, archivage et sélection sur le plan |

## Fonctions développées et réutilisées

- Sidebar vert profond, rubrique active dorée, groupes de navigation, état réduit
  mémorisé et menu mobile avec boucle de focus/Échap, réutilisant les protections existantes.
- Navbar avec recherche globale réelle dans les contenus, lieux, QR et profils autorisés.
  Les résultats ouvrent la rubrique avec son filtre ; les accès rapides ouvrent un formulaire.
- Dashboard : comptes exacts, visiteurs/administrateurs, publications/brouillons,
  étapes, archives et QR actifs. Histogramme des inscriptions sur six mois, construit
  depuis les dates des comptes, sans tendance fictive. Les données techniques de test
  préexistantes font partie des contenus réels et restent incluses dans les compteurs.
- Utilisateurs : annuaire, recherche, rôles, statuts réels, dernière connexion,
  fiche, photo/initiales, méthode de connexion, édition des noms et progression vérifiée.
  Le changement de rôle conserve sa RPC et une confirmation explicite.
- Profil administrateur dans l’interface administrative.
- Enquête : fiche avec informations, étapes propres au parcours, questions, archives,
  QR, accès aux statistiques et prévisualisation autorisée.
- Enquêtes/étapes/archives : publication, archivage réversible et restauration en brouillon.
  Suppression définitive limitée aux brouillons d’enquête **sans étape ni progression**,
  avec contrôle serveur et confirmation. Aucune suppression de contenu historique pour les tests.
- Étapes : ordre atomique, lieu, consigne et contenu historique séparés ; l’ancien client
  conserve le contenu s’il ne transmet pas ce champ. Les identifiants et QR ne sont pas régénérés.
- Questions : réponses et explication existantes, ajout de propositions, confirmation avant
  modification d’une question publiée. La même RPC alimente la validation des visiteurs.
- Lieux : coordonnées et accessibilité existantes, sélection d’un point sur le plan,
  alternative clavier par les champs X/Y. Il s’agit du plan interne du Fort, sans GPS.
- Médiathèque : liste/galerie, filtres et pagination existants, aperçus réels,
  métadonnées historiques, recto-verso à partir de chemins existants et renouvellement
  des accès signés toutes les 45 secondes lorsque la page est visible.
- QR : images réelles, aperçu agrandi existant, copie, PNG, SVG, planche HTML imprimable
  et PDF pilote. Mode temporaire Preview pour les aperçus/exports PNG et SVG ; le domaine
  stable en base et les cinq liens imprimés `/#/e/101` à `/#/e/105` sont conservés.
- Statistiques : visiteurs avec progression, parcours sauvegardés, parcours terminés,
  progression moyenne, réponses vérifiées, part des étapes validées et export CSV agrégé.
  Le filtre d’enquête utilise les identifiants réels.
- Journal des huit opérations récentes réellement enregistrées, sans notifications simulées.

## Supabase et confidentialité

Quatre migrations compatibles ont été préparées avec la CLI, vérifiées dans des
transactions annulées, puis appliquées au projet **`tknqwqrweynpzmifgyzd`**.
Les noms de fichiers ont été alignés sur les versions réellement enregistrées :

1. `20261215004435_admin_final_insights.sql` : résumés sans carnet,
   fiche utilisateur, édition limitée aux noms et verrou transactionnel commun
   aux changements de rôle pour protéger le dernier administrateur.
2. `20261215004905_admin_directory_status.sql` : annuaire enrichi et agrégats par étape.
3. `20261215005306_admin_editorial_lifecycle.sql` : ajout de l’état `archive`,
   préservation du contenu des étapes et suppression contrôlée des brouillons vides.
4. `20261215084611_admin_invite_throttle.sql` : réservation transactionnelle limitée
   des invitations, dans le journal sous RLS ; l’adresse cible est remplacée par une empreinte.

La reprise a confirmé l’historique distant avant intervention. Les trois premières
migrations n’ont pas été réappliquées. Seul le contrôle des répétitions est ajouté en phase 2.1.

Les nouvelles lectures privilégiées utilisent un `search_path` vide et vérifient
`memorial_private.is_admin()`, qui contrôle le rôle en base **et la session active**.
Le droit anonyme est explicitement révoqué. La progression retournée ne contient ni
`snapshot`, ni notes, ni réponses sélectionnées, ni archives personnelles du carnet.
La RPC de suppression ne contourne RLS que pour vérifier l’existence de progressions
associées et empêcher une suppression en cascade involontaire.

`validate_visitor_answer` et `merge_visitor_progress` restent inchangées. Les statistiques
lisent uniquement les validations `verified` calculées côté serveur. Un changement de
correction conserve les réussites déjà acquises, attachées à l’identifiant public de
question ; les réponses futures utilisent la nouvelle correction. Aucune réinitialisation
globale des visiteurs n’a été effectuée.

Le bucket privé et ses politiques sont conservés. Une modification commune
est justifiée par les avatars Google : `vercel.json` autorise les images provenant de
`https://lh3.googleusercontent.com` dans `img-src`. Les scripts, callbacks et permissions
de visite ne sont pas élargis. Aucune clé privilégiée n’est ajoutée au frontend.

L’advisor signale les RPC `SECURITY DEFINER` accessibles à `authenticated` : cette
exposition est intentionnelle et protégée par la vérification administrative interne,
testée avec visiteur/anonyme/session révoquée. Les tables historiques sans politique
restent fermées sous RLS. L’avertissement préexistant sur la protection contre les mots
de passe compromis n’a pas entraîné de changement de configuration Auth.

## Invitation : service actif et durci

Le service admin-invite a été activé après accord explicite du propriétaire.
La reprise a vérifié que la version 1 distante était identique au source local.
Une lacune a ensuite été identifiée : absence de limitation applicative des répétitions.
Un redéploiement nécessaire a installé la version **2**, état **ACTIVE**, avec :

- vérification du JWT avec getUser, puis du rôle et de la session active par RPC ;
- refus des origines non autorisées, méthodes et paramètres inattendus ;
- refus explicite d’un rôle, de métadonnées ou d’une redirection injectés ;
- limite de taille à 4 096 caractères et validation de l’adresse ;
- réservation transactionnelle : cinq invitations par administrateur et par heure,
  une tentative par adresse sur dix minutes, y compris en cas de requêtes concurrentes ;
- refus fermé si le contrôle de quota est indisponible ;
- rôle visiteur par défaut, clé privilégiée exclusivement côté serveur ;
- erreurs d’envoi génériques, sans détails SMTP internes.

verify_jwt=false est intentionnel : l’identité est vérifiée explicitement dans
la fonction, puis la session est recontrôlée en base. Les tests distants utilisent
uniquement le mode dry_run et des requêtes invalides. Le quota est testé en appelant
sa RPC de réservation, **sans transmettre les adresses techniques au service d’envoi**.
Les cinq réservations techniques du premier contrôle ont été nettoyées par leurs IDs exacts.
Le rejeu concurrent a réservé exactement cinq lignes techniques, puis celles-ci ont
été supprimées par leurs IDs et empreintes exacts. La version 2 distante a été
comparée à nouveau au fichier local : égalité après normalisation des fins de ligne.
Les erreurs SMTP sont simulées dans les tests unitaires. Aucun envoi réel ni aucun
changement de configuration Google/SMTP n’a été réalisé pendant la validation.

## Préservation du visiteur

Les sources de landing, connexion, routeur, scène Three.js, carnet et validation de
progression restent inchangées. Une classe de portée vm-real-journey a été ajoutée
au conteneur du parcours réel et aux règles de fresque de phase 1.6 : elles ne
s’appliquent plus à la maquette autonome. Cette fuite de styles plaçait sa galerie
au-dessus du bouton « Ouvrir mon carnet ». Le clic réel est de nouveau testé ;
le rendu du parcours réel conserve les mêmes règles et aucune logique de progression ne change. L’ancien test
qui assimilait sélection et réussite a été adapté pour vérifier la réponse serveur
avant de continuer. Le test de synchronisation attend un dossier ouvert, contrôle
la réponse RPC puis la note retrouvée dans une seconde session. Les assertions
de refus d’accès et de progression restent présentes.

## Vérifications et captures

Validation locale finale du 15 décembre 2026 :

| Campagne | Réussis | Échoués | Ignorés | Suite donnée |
| --- | ---: | ---: | ---: | --- |
| TypeScript et build Vite | 2 | 0 | 0 | Build final après correction clavier |
| Node Auth, configuration, e-mails, invitation et callback | 22 | 0 | 0 | Aucun envoi réel |
| Supabase, annuaire, RLS, Storage, RPC, rôles, invitation | 9 | 1 | 0 | Coupure TLS ECONNRESET ; seul test concerné rejoué : 1 réussi |
| Playwright complet ordinateur et mobile | 99 | 1 | 12 | Attente initiale du dossier phase 1.6 trop courte ; corrigée puis ses 6 scénarios rejoués avec succès |
| Phase 1.6 et renouvellement des médias privés | 8 | 0 | 0 | Renouvellement à 46 secondes avec horloge navigateur simulée |
| Carte 1280/390, ordinateur et mobile | 4 | 0 | 0 | Transformation SVG et fermeture clavier vérifiées |
| Preview : administration, Auth, visiteur, QR, en-têtes | 32 | 1 | 0 | Ancien test QR supposant une progression vide ; prérequis corrigé sans réinitialisation |
| Preview : QR selon progression serveur, deux comptes techniques, ordinateur/mobile | 4 | 0 | 0 | Parcours achevé accessible, étapes non atteintes verrouillées, cinq QR visibles et carnet fonctionnel |

Les 12 exclusions de la campagne complète correspondent à deux contrôles d’en-têtes
réservés à l’hébergement, six validations humaines Google/e-mail/réinitialisation et
quatre contrôles QR réservés à une Preview. Les tests de carte ont aussi révélé un
défaut de fermeture après un clic SVG non focalisable : correction du gestionnaire
Échap et rejeu réussi. Deux lancements techniques sans variables ou sans réseau
autorisé ont échoué avant validation de la carte ; ils ne sont pas comptés comme réussis.
La campagne complète n’a pas été relancée intégralement après les corrections ciblées.
Les vérifications de Preview et Google humain sont consignées ci-dessous après déploiement.
Les réussites finales s’appuient sur les sorties réellement observées ; les campagnes
initialement échouées restent visibles dans ce tableau. Aucun échec applicatif bloquant
ne reste connu après les corrections et leurs rejeux ciblés.
Sur la Preview, les 32 scénarios réussis couvrent notamment les cinq résolutions,
axe, fiches, avatars, carte, médiathèque, exports, connexion e-mail, refus visiteur,
déconnexion, synchronisation entre sessions, cinq réponses vérifiées, fresque et
repli sans WebGL. Le seul test distant échoué imposait « Étape à venir » après
achèvement du parcours : il lit maintenant le snapshot serveur et vérifie aussi
le bouton désactivé pour une étape verrouillée. Les deux états ont été rejoués avec succès.

Restent volontairement hors validation : envoi réel d’invitation, réception d’e-mail,
réinitialisation par lien reçu et scan physique d’un QR sur téléphone. Aucun de ces
contrôles ne bloque l’accès à la Preview ; ils ne sont pas déclarés réussis. Le test
Google personnel, distinct du démarrage PKCE simulé, est désormais validé ci-dessous.

Commandes principales exécutées (PowerShell, avec `node` et les fichiers privés ignorés) :

```powershell
npm.cmd run build
node --test server/auth.test.js tests/auth-config.test.mjs tests/email-templates.test.mjs tests/admin-invite.test.mjs tests/admin-preview-config.test.mjs
node --env-file=.env --env-file=.env.test --test --test-concurrency=1 tests/security.test.mjs tests/admin-directory.test.mjs tests/admin-final-security.test.mjs tests/admin-invite-live.test.mjs
node --env-file=.env --env-file=.env.test node_modules/@playwright/test/cli.js test
node scripts/check-admin-release.mjs
git diff --cached --check
```

Le rejeu distant utilise `BASE_URL` fixé à l’origine Preview immuable et sélectionne
les fichiers admin-final, admin-redesign, admin-map, admin-media-qr, auth-admin,
visitor-phase16, visitor-mockup, visitor-qr-phase15, production et oauth-start,
avec `--project=desktop`. Les deux cas QR de phase 1.5 sont ensuite vérifiés sur
les deux projets ordinateur/mobile, avec et sans progression acquise.
L’avertissement préexistant sur la taille du module Three.js reste non bloquant.

Les contrôles responsive couvrent 1920 × 1080, 1440 × 900, 1280 × 800,
768 × 1024 et 390 × 844, avec axe WCAG A/AA, clavier, filtres et absence de débordement.
Les captures réelles de la phase 2 sont dans `docs/admin/phase2/` ; les noms, e-mails
et champs de fiche sont masqués. Les captures antérieures restent dans
`docs/admin/captures/`. Les campagnes de test peuvent faire varier les compteurs.
Les captures visiteur historiques restent identiques à Git. Les nouvelles images
produites pendant les tests sont sauvegardées avec vérification SHA-256 sous
`.local-verification/`, répertoire ignoré, avant restauration des seuls PNG générés.
Les nouvelles captures administratives masquées sont conservées dans la livraison.

| Vue | Avant | Après |
| --- | --- | --- |
| Tableau de bord | [Première refonte](docs/admin/captures/apres-dashboard-1920.png) | [Ordinateur](docs/admin/phase2/dashboard-1440.png), [smartphone](docs/admin/phase2/dashboard-390.png) |
| Navigation réduite | Première refonte conservée dans Git | [Voir](docs/admin/phase2/sidebar-reduite-1440.png) |
| Fiche utilisateur | Absente | [Voir](docs/admin/phase2/fiche-utilisateur-1440.png) |
| Dossier d’enquête | Absente | [Voir](docs/admin/phase2/detail-enquete-1440.png) |
| Galerie des archives | Liste précédente conservée | [Voir](docs/admin/phase2/mediatheque-galerie-1440.png) |

## Limites explicites

- La maquette administrative manque ; la fidélité à cette image absente ne peut être évaluée.
- Invitation activée après accord explicite. Désactivation/réactivation et suppression
  Auth non activées ; aucun bouton simulé ne les promet. Ces opérations nécessitent
  une implémentation serveur et une coordination avec les protections de rôle.
- Le bucket existant autorise uniquement JPEG/PNG/WebP jusqu’à 5 Mo. L’import audio/PDF
  et la suppression de médias supposés inutilisés ne sont pas activés ; aucune politique
  Storage n’a été élargie sans validation. Le verso peut utiliser un chemin déjà importé.
- Une seule question par étape est conservée, en raison de `questions.etape_id unique`.
- Pas d’historique de tentatives, de consultations d’archives ou de scans : aucun taux
  de réussite par tentative ni classement fictif de difficulté. Pas de date de début/fin
  de parcours ; `updated_at` n’est pas présenté comme telle. Aucun filtre temporel
  trompeur n’est appliqué à ces événements absents.
- Le PDF prêt à télécharger reste limité aux cinq QR pilotes. Une sélection quelconque
  peut être imprimée depuis la planche HTML, puis enregistrée en PDF par le navigateur.
- La liste reste paginée côté interface après récupération en lots, comme dans la refonte
  précédente. Le journal affiche les huit dernières opérations.
- Le scénario de concurrence du dernier administrateur n’a pas été exécuté en supprimant
  ou rétrogradant des comptes personnels. Le verrou et le contrôle de comptage sont en
  SQL ; le refus de rétrograder son propre compte est testé réellement.
- Le chargement d’une image d’avatar et le repli sont testés avec une ressource réseau
  contrôlée et une panne injectée, sans modifier un compte.
  Le consentement Google humain et le scan physique sur téléphone restent distincts
  des tests automatisés et ne sont pas déclarés réussis sans preuve.

## Git, Preview et retour arrière

Branche distante : [refonte/interface-finale](https://github.com/MohcineBoutahiri/Memorial/tree/refonte/interface-finale).
Commit applicatif déployé : `2c097dae400d1f22a4264edcb2fb92f1e32b3c69`.
Preview : https://memorial-1s8ss6tua-mohcineboutahiris-projects.vercel.app
Déploiement : `dpl_DVpHypaRCL2nnwFt4bbr3L7MyJW2`, état READY, cible Preview.
Il a été créé après vérification de l’absence de déploiement pour ce SHA exact.
Les commits de documentation suivants ne changent pas le code applicatif déployé.

Le callback exact `https://memorial-1s8ss6tua-mohcineboutahiris-projects.vercel.app/**`
a été ajouté avec `scripts/allow-admin-preview.mjs --apply`. La vérification finale
confirme une seule modification déclarée, les huit redirections antérieures conservées
et la Site URL inchangée : `https://memorial-indol.vercel.app`.
Aucun paramètre Google OAuth ou SMTP n’a été envoyé dans cette mise à jour.

La production a été recontrôlée après publication : toujours le déploiement
`dpl_8xUWsTuG9LBDbtainJxAMJsTux7P`, commit
`53d3ec0e3936be5db058a29ca972ea45469b9ce1`. Aucune promotion ni fusion n’a été faite.

### Test Google personnel dans Opera

Le propriétaire a effectué lui-même la connexion Google puis confirmé l’arrivée au
dashboard. La lecture de la page a confirmé le même domaine Preview, `/admin`,
le rôle administrateur, les indicateurs réels, la liste des enquêtes, les statistiques,
le profil administrateur et l’accueil public, sans erreur affichée. Les formulaires
n’ont pas été soumis et aucun compte ou contenu personnel n’a été modifié.
Le propriétaire a ensuite cliqué lui-même sur Déconnexion et confirmé le retour à l’accueil.
Un nouvel accès à `/admin` a été effectué dans le même onglet Opera : redirection
vers `/connexion`, formulaire de connexion visible et dashboard absent. Test validé.
Le connecteur Opera n’expose pas de clic et l’outil node_repl nécessaire au skill
Computer Use est absent ; aucune automatisation alternative de session n’a été utilisée.

Pour revenir à l’interface précédente, utiliser la Preview visiteur immuable du
commit `ec5d1c4` ou un checkout de `a05739b`. Les RPC additives peuvent rester en place.
Ne pas retirer l’état `archive` tant que des contenus l’utilisent. Toute migration
inverse nécessite une revue séparée et ne doit pas effacer de données. Le domaine
de production, les cinq codes imprimés et les données de carnet restent conservés.
