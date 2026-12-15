# Memorial — Validation phase 3.1 : arrivée et dossier visiteur

## Périmètre du 15 décembre 2026

La phase 3.1 est traitée avant la poursuite de l’audit global demandé en phase 3.
Cette livraison modifie uniquement le frontend, ses tests et sa documentation.
Elle ne constitue pas un feu vert global pour la production.
Branche : `refonte/interface-finale`, base `aa788f7`.

Le correctif SQL `20261215130000_progress_rpc_write_boundary.sql` et le test
`tests/phase3-progress-security.test.mjs`, préparés pendant l’audit de sécurité,
sont conservés localement, hors du commit de cette intervention. L’application
autorisée du correctif et ses prérequis restent à reprendre séparément : aucune
migration n’a été appliquée pendant la correction d’interface.

## Reproduction et causes constatées

Chrome réel sous Playwright a reproduit le problème sur ordinateur et smartphone,
avec un compte technique et une enquête temporaire isolée à progression vide.
Les cinq étapes et les références d’archives sont copiées pour le test, puis les
fiches temporaires sont supprimées par leurs IDs. Aucun fichier historique,
QR pilote, compte ou carnet personnel n’est modifié.

Deux causes distinctes sont observées :

1. Le clic est bien déclenché. Le bloc QR reste haut d’environ 397,5 px, contre
   493 px disponibles dans le panneau ordinateur et 284 px sur le mobile testé.
   Le contenu du dossier est inséré sous ce bloc, sans déplacement vers la consigne.
2. La trace réseau montre un envoi `unlocked: [1]` à `merge_visitor_progress`, puis
   une réponse HTTP 200 contenant `unlocked: null`. La fusion frontend remplaçait
   alors l’arrivée locale, ce qui faisait réapparaître le bouton de confirmation.

Il ne s’agit pas d’un clic intercepté par Three.js. Aucune erreur JavaScript ou
réponse RPC en échec n’est nécessaire pour reproduire ce conflit.

## Correction

- `VisitorJourneyView.vue` : action d’arrivée protégée contre les doubles clics,
  message « Arrivée confirmée », retour explicite en cas de panne réseau et bouton
  de nouvelle tentative ; consigne focalisable et défilement limité au panneau.
- Le QR devient compact après l’arrivée : miniature de 48 px, boutons Agrandir et
  Copier conservés. Le contenu d’enquête passe en priorité. Le QR reste consultable
  en remontant le panneau ; ses destinations sont inchangées.
- Lors d’un changement d’étape, la position du panneau est réinitialisée de manière
  cohérente. Un dossier déjà ouvert sur cet appareil ne redemande pas l’arrivée.
- `progress.ts` : conservation des arrivées locales dans la fusion frontend.
  Cette conservation concerne uniquement `unlocked`. `done` et `verified` continuent
  à provenir des réponses du serveur, et `isReachable` conserve son contrôle existant.
- La campagne mobile a également révélé une réponse sélectionnée pendant une
  synchronisation en vol, puis effacée par son résultat. La fusion conserve maintenant
  les choix modifiés depuis le départ de cette requête. Un choix de réponse n’est
  toujours jamais une validation : les états `done` et `verified` restent distincts.
- Les styles ajoutés sont limités à `.vm-real-journey`, sans retouche de la maquette,
  de la landing, de l’administration ou de la fresque.

L’action d’arrivée n’appelle ni `go`, ni `setView`, ni le chargement de la scène.
Le canvas Three.js reste le même après le clic ; la caméra n’est pas repositionnée.

## Validation et captures

Le test `visitor-arrival.spec.ts` couvre les cinq étapes avec 0/5 au départ :
arrivée, dossier et archives, QR agrandi, réponse incorrecte sans réussite,
réponse correcte vérifiée par le serveur, passage progressif et fresque complète.
Il couvre également l’actualisation, la note retrouvée dans une seconde session,
la panne réseau simulée et la nouvelle tentative. Les données de test sont isolées.

Les deux scénarios initiaux ordinateur/mobile ont réussi avant l’ajout de la panne
réseau. Cette dernière a révélé que le message de reprise devait rester visible
même lorsque la session de progression attend une synchronisation : correction faite.
La campagne visiteur complète sur les sources finales est terminée : **50 réussis,
0 échoué, 6 ignorés**, en 6,7 minutes. Les six exclusions concernent uniquement
des contrôles réservés à une origine Preview (trois sur chacun des deux projets).
TypeScript et le build Vite sont réussis ; le contrôle des secrets et du diff est réussi.
Une première campagne complète a donné 47 réussites, 3 échecs et 6 exclusions :
le conflit de choix en vol, puis deux attentes de chargement initial trop courtes.
Ces causes ont été corrigées, et la campagne entière a été relancée avec succès. Le scénario
de chargement attend désormais la fin de l’écran de chargement, sans retirer
les assertions de visibilité ni les protections de progression.
L’avertissement historique de taille du module Three.js reste présent.

| Capture | Ordinateur | Smartphone |
| --- | --- | --- |
| Blocage original après clic | [Voir](docs/visiteur/phase31/desktop-blocage-original-apres-clic.png) | [Voir](docs/visiteur/phase31/mobile-blocage-original-apres-clic.png) |
| Avant confirmation | [Voir](docs/visiteur/phase31/desktop-avant-arrivee.png) | [Voir](docs/visiteur/phase31/mobile-avant-arrivee.png) |
| Après correction et confirmation | [Voir](docs/visiteur/phase31/desktop-apres-arrivee.png) | [Voir](docs/visiteur/phase31/mobile-apres-arrivee.png) |

Les captures masquent l’identité du compte technique. Les premiers tests de
reproduction ont révélé un nettoyage incomplet de leurs copies d’archives : les
deux fixtures concernées ont été nettoyées, puis le `finally` du test a été corrigé.

## Limites et suite de l’audit

- La réponse serveur `unlocked: null` n’est pas corrigée en base dans cette phase.
  L’arrivée reste conservée sur l’appareil ; sur une nouvelle session sans cache,
  une confirmation peut encore être nécessaire. La synchronisation des notes et
  des réussites est vérifiée séparément. Ne pas annoncer une synchronisation
  inter-appareils de l’arrivée comme validée.
- La faille d’écriture directe des snapshots découverte en phase 3 reste ouverte
  tant que le correctif SQL préparé n’a pas été appliqué et vérifié selon les
  prérequis demandés. Elle empêche de conclure à une validation sécurité globale.
- Les scans physiques et la réception d’e-mails ne sont pas testés ici.
- L’audit complet des fonctionnalités manquantes, de la restauration et de la
  préparation de production reste à reprendre après cette livraison ciblée.

## Livraison et retour arrière

Le commit applicatif `0b490038943e108ca014d7dec1beeeda71b0f721` est poussé sur la
branche de refonte. Preview :
https://memorial-45dpy4c5u-mohcineboutahiris-projects.vercel.app

Lien direct de test :
https://memorial-45dpy4c5u-mohcineboutahiris-projects.vercel.app/#/enquete/1/etape/1

Déploiement : `dpl_Ad7A7ATsca3goutppQhufQUCpQNe`, créé depuis ce SHA exact.
Les commits de documentation suivants ne changent pas le code applicatif déployé.
Aucun déploiement en production.
Le callback éventuel est limité à l’origine exacte de cette Preview, avec
conservation des redirections, de la Site URL, de Google OAuth et de SMTP.
Son ajout a d’abord été bloqué par le contrôle automatique, qui interprétait la
restriction frontend comme interdisant cette écriture persistante d’authentification.
Après autorisation explicite supplémentaire du propriétaire, le callback exact a
été appliqué et vérifié : une seule modification déclarée, neuf redirections
antérieures conservées et Site URL toujours `https://memorial-indol.vercel.app`.
Google OAuth et SMTP n’ont pas été modifiés.

La Preview est READY. Dix contrôles distants ont réussi (dont l’arrivée sur cinq
étapes, les QR agrandis/décodés et les en-têtes). Deux anciens tests QR attendaient
encore le bouton redondant « Ouvrir étape », désormais masqué lorsque le dossier
est déjà ouvert : ils vérifient maintenant le QR compact, le dossier effectivement
visible et ce bouton masqué. Le contrôle de désactivation reste présent pour les
étapes verrouillées. Leur rejeu ordinateur/mobile est consigné avant clôture.
Le rejeu final a donné **4 réussites, 0 échec, 0 exclusion**, sur la Preview déployée,
avec les deux comptes techniques, sur ordinateur et smartphone. Aucun changement
applicatif n’a été nécessaire après le déploiement ; seuls le test et ce rapport
ont été actualisés. Bilan distant conservé : première campagne 10 réussites et
2 échecs d’assertion obsolète, puis les 4 scénarios QR corrigés réussis.

La production a été relue : toujours le déploiement
`dpl_8xUWsTuG9LBDbtainJxAMJsTux7P`, commit
`53d3ec0e3936be5db058a29ca972ea45469b9ce1`.
Les captures historiques générées à nouveau par les suites sont sauvegardées
sous `.local-verification/` avec comparaison SHA-256, puis les anciens PNG suivis
sont restaurés. Les six captures masquées de phase 3.1 restent dans cette livraison.

Pour revenir à l’interface précédente : réutiliser la Preview immuable du commit
`2c097da` ou annuler uniquement le commit frontend de phase 3.1. Aucune migration
inverse n’est nécessaire pour cette correction. Les travaux SQL locaux distincts
doivent rester conservés.
