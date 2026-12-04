# Rapport — Défi FläktGroup « Jour 1 → Dernier jour »

**Nuit de l'Info 2026** · Sujet : *le musée des réussites de l'Humanité (2006–2046)* · Défi transversal FläktGroup : Ergonomie / Accessibilité

| | |
|---|---|
| Équipe | **APK build** |
| Application | https://jour1-dernier-jour.vercel.app |
| Code source | https://github.com/24257q/jour1-dernier-jour |

---

## 1. Le défi

Chez FläktGroup, l'arrivée et le départ d'un collaborateur font intervenir plusieurs personnes : les RH demandent le compte, l'IT vérifie le matériel (et peut suspendre le dossier le temps d'une demande de budget), le manager reçoit un récapitulatif. Au départ, la boîte mail doit être surveillée un temps, puis l'IT et le manager doivent être relancés avant la fermeture. Dans un contexte international, des étapes sont oubliées.

**Notre objectif : que chaque étape soit visible, et que personne ne soit oublié.**

### Dans le sujet de la nuit : le musée des réussites de l'Humanité

Le défi FläktGroup est transversal : il s'ajoute au sujet national. Notre équipe a choisi le **musée des réussites de l'Humanité (2006–2046)**. Un musée qui veut être « ouvert à tous » doit d'abord bien accueillir les personnes qui le font vivre : guides-conférenciers, commissaires d'exposition, médiateurs numériques, restaurateurs d'œuvres et agents d'accueil, sur plusieurs sites et dans plusieurs fuseaux horaires.

L'application gère donc le cycle de vie du compte de **chaque membre de l'équipe du musée** :

| Étape | Au musée |
|---|---|
| Demande | Les RH demandent le compte d'une nouvelle guide-conférencière, avec son matériel : tablette de visite, audioguide, badge d'accès aux réserves |
| Validation | L'équipe numérique peut mettre la demande en pause (« Tablette de visite indisponible : demande de budget en cours ») |
| Accueil | Charte d'accueil des visiteurs (accueillir chaque visiteur quel que soit son handicap, protéger leurs données), puis tour des salles avec son manager |
| Départ | Fermeture du compte à la date prévue, puis effacement des données après la durée de conservation |

Le moteur reste le même : le musée n'est que le contexte. L'accessibilité que nous demandons au musée pour ses visiteurs, nous l'appliquons à son outil interne (lecture facile, trois langues dont l'arabe, clavier, lecteurs d'écran).

## 2. Notre réponse aux 6 éléments attendus

| # | Élément attendu | Notre réponse | Où le voir |
|---|---|---|---|
| 1 | Arrivée en plusieurs étapes, validée par un autre rôle (acceptée / refusée / en attente / en pause) | Le RH crée la demande ; l'administrateur la prend en charge puis la valide ou la refuse (motif obligatoire) ; l'administrateur ou l'IT peut la mettre en pause (motif obligatoire) et la reprendre. | `/demandes`, `/demandes/nouvelle` |
| 2 | Suivi en temps réel | Barre de progression, statut en toutes lettres, historique complet (qui, quoi, quand, pourquoi). La page se met à jour toute seule toutes les 5 s, et le changement est annoncé aux lecteurs d'écran. | `/demandes/[id]` |
| 3 | Récapitulatif d'activation et onboarding guidé | À la validation, le compte est créé avec un **lien d'activation personnel** (usage unique, 7 jours), que les RH ou l'admin copient et transmettent : le nouvel arrivant choisit lui-même son mot de passe. Un récapitulatif (identifiant, accès, matériel, date d'arrivée) est envoyé au RH, au manager et au nouvel arrivant. Celui-ci suit un parcours d'accueil en 5 étapes ; son manager est prévenu à la fin. | `/onboarding` |
| 4 | Départ maîtrisé, conservation au choix, rappel avant suppression (RGPD) | Fermeture planifiée, conservation standard (30 j) ou longue (90 j), rappel 3 jours avant la fermeture, rappel 7 jours avant la suppression, puis anonymisation des données. Tâche automatique quotidienne. | `/departs` |
| 5 | Parcours accessible (clavier, lecteur d'écran, contrastes) | Voir la partie 5 : 0 violation axe-core (WCAG 2.2 AA) sur 54 pages (18 pages × 3 langues), Lighthouse Accessibilité 100. | Toute l'application |
| 6 | Explication des choix de conception | Ce rapport. L'application reste un produit fini, sans texte explicatif ni éléments de démonstration. | — |

### Au-delà de la consigne : « Qui a la main ? »

Le défi part d'un constat : *« il est vite arrivé qu'une étape soit oubliée »*. Un statut (« En pause ») ne dit pas **qui** doit agir. Nous avons donc fait de chaque dossier ouvert une **balle qui est toujours dans le camp de quelqu'un** :

- **Une personne nommée, une action, une échéance.** Chaque dossier affiche qui a la main (« Inès IT »), ce qu'on attend d'elle (« Lever la pause : matériel, budget »), depuis quand (« 16 jours ») et avant quand. Si personne n'est encore désigné, c'est toute l'équipe concernée qui a la main.
- **Des délais par étape** : 1 jour pour prendre en charge, 2 jours pour décider, 7 jours de pause (le temps d'une demande d'investissement), 3 jours pour activer son compte.
- **Relance, puis alerte, automatiquement.** Délai dépassé : la tâche quotidienne relance la personne qui a la main. Deux fois le délai : elle alerte aussi les RH, le manager et les administrateurs. Chaque niveau n'est envoyé qu'une fois, et tout repart de zéro à l'étape suivante.
- **Le bon destinataire.** Le nouvel arrivant ne peut pas encore se connecter : si son compte n'est pas activé, ce sont les RH, qui lui ont transmis le lien, qui sont relancés.
- **Des équipes dans plusieurs pays.** Chacun choisit son fuseau horaire. Quand un dossier attend quelqu'un d'un autre pays, on voit son heure locale (« Il est 07:15 pour Inès IT, heure de l'Inde ») : on sait s'il est raisonnable de l'appeler.
- **Une vue d'ensemble.** Le tableau de bord liste « Ce qui attend quelqu'un », les retards en premier, avec « C'est à vous » sur ce qui vous concerne. La liste des demandes a une colonne « Qui a la main ».

Les règles sont dans `src/lib/handoff.ts`, pures et testées (6 tests). Le retard est toujours écrit en toutes lettres (« En retard de 10 jours »), jamais signalé par la seule couleur.

![Qui a la main : tableau de bord](docs/captures/17-qui-a-la-main.png)
![Qui a la main : la page d'un dossier en retard](docs/captures/18-qui-a-la-main-dossier.png)

### Au-delà de la consigne : la « lecture facile » (FALC)

L'accessibilité ne s'arrête pas au clavier et au lecteur d'écran. Un nouvel arrivant peut avoir une **déficience intellectuelle**, des **troubles de la lecture** (dyslexie), ou découvrir la langue. Pour lui, *« Activer la double authentification »* ne veut rien dire.

Nous avons ajouté un mode **Lecture facile**, inspiré des règles européennes du **FALC** (*Facile à lire et à comprendre*) :

- **Des textes réécrits, pas raccourcis.** Une idée par phrase, une phrase par ligne, des mots courants, pas d'abréviation (« RH » devient « les ressources humaines »), le lecteur est vouvoyé. Exemple : *« Activer la double authentification »* devient *« Protéger votre compte avec votre téléphone »* ; puis *« À chaque connexion, elle vous donne un code. Ainsi, personne d'autre ne peut entrer dans votre compte. »*
- **Le parcours du nouvel arrivant d'abord** : connexion, activation, règles du mot de passe, les 5 étapes d'accueil, son tableau de bord, son départ, et ses notifications (bienvenue, rappels).
- **Un pictogramme par étape d'accueil** (clé, téléphone, ordinateur, document, poignée de main).
- **Une mise en page plus lisible** : texte 12,5 % plus grand, plus d'espace entre les lignes et les mots, liens soulignés, texte secondaire en noir plutôt qu'en gris, jamais de texte coupé.
- **Trois langues**, y compris l'arabe (sans espacement des lettres, qui casserait les liaisons).
- **Facile à trouver** : un interrupteur sur les pages de connexion, d'activation et d'accueil, et dans le menu *Affichage* de l'en-tête (avec le mode sombre). Le choix est mémorisé et appliqué avant le premier affichage, sans clignotement.

Les deux versions sont dans la page ; seule celle du mode choisi est affichée, et l'autre est ignorée par les lecteurs d'écran. L'audit axe-core donne **0 violation sur 54 pages en lecture facile** aussi.

![Lecture facile : l'accueil d'un nouvel arrivant](docs/captures/19-lecture-facile.png)

## 3. Démonstration en 5 minutes

Chaque personne se connecte avec **son adresse e-mail et son propre mot de passe**. Les adresses des comptes de démonstration (`admin@demo.fr`, `rh@demo.fr`, `it@demo.fr`, `manager@demo.fr`, `yanis@demo.fr`, `paul@demo.fr`, `emma@demo.fr`, `bruno@demo.fr`) et **le mot de passe commun de démonstration sont fournis au jury avec le dossier** (ils ne sont ni sur le site ni dans le code).

1. **RH (`rh@demo.fr`)** → *Demandes* → *Nouvelle demande*. Envoyer le formulaire vide : les erreurs sont listées en haut et reliées à chaque champ. Le remplir et l'envoyer.
2. Dans **une seconde fenêtre privée**, **Admin (`admin@demo.fr`)** → ouvrir la même demande → *Prendre en charge*.
   → **Dans la fenêtre du RH, le statut change tout seul en moins de 5 secondes.**
3. **IT (`it@demo.fr`)** → *Mettre en pause* sans motif : refusé. Avec motif (« Tablette de visite en rupture ») : en pause. Puis *Reprendre le traitement*.
4. **Admin** → *Valider et créer le compte* : un **lien d'activation** s'affiche (bouton *Copier*). L'ouvrir dans une autre fenêtre privée : le nouvel arrivant choisit son mot de passe et arrive directement sur son accueil, première étape cochée. Le lien ne fonctionne plus ensuite. Le récapitulatif est dans les notifications du manager.
5. **Collaborateur (`yanis@demo.fr`)** → *Mon accueil* : cocher les étapes, le manager est prévenu à la fin.
6. **Admin** → *Tableau de bord* : « Ce qui attend quelqu'un ». Samir est en pause depuis 16 jours chez Inès (IT), en retard ; Nora attend d'être prise en charge.
7. **Admin** → *Départs* → *Exécuter les échéances maintenant* : Nora est relancée, Samir déclenche une alerte (Inès, RH, manager, administrateurs), puis rappel avant fermeture (Bruno), rappel avant suppression (Claire), suppression RGPD (Denis devient « Compte supprimé »). Relancer la tâche : rien n'est envoyé deux fois.
8. **Manager (`manager@demo.fr`)**, qui travaille depuis Dubaï : l'alerte sur Samir est dans ses notifications. Dans *Mon compte*, il peut changer de fuseau horaire.
9. **Collaborateur (`yanis@demo.fr`)** → *Mon accueil* → interrupteur **Lecture facile** : les textes deviennent simples, une phrase par ligne, avec un pictogramme par étape. Essayer aussi en arabe.

> Les données de démonstration se remettent à zéro avec `npm run db:seed`. Le mot de passe des comptes de démonstration est la valeur de `DEMO_PASSWORD`, communiquée avec le dossier : il n'apparaît pas sur le site.

![Suivi d'une demande en pause](docs/captures/04-suivi-demande-en-pause.png)

## 4. Architecture

| Couche | Choix | Pourquoi |
|---|---|---|
| Application | **Next.js 16** (App Router, Server Components, Server Actions) + TypeScript | Interface et logique serveur dans un seul projet ; les données sensibles ne quittent pas le serveur. |
| Interface | Tailwind CSS, composants HTML natifs | Pas de bibliothèque lourde : les éléments natifs (boutons, cases, listes) sont accessibles par nature. |
| Données | **PostgreSQL** (Prisma Postgres) + **Prisma 7** | Schéma typé, migrations versionnées et appliquées automatiquement à chaque déploiement. |
| Hébergement | **Vercel** + **Vercel Cron** | Déploiement à chaque fusion sur `main`, tâche quotidienne pour les échéances. |

### Le cœur : trois ensembles de règles, testés

- **`src/lib/workflow.ts`** : la machine à états des demandes (qui peut faire quoi, et depuis quel état).
- **`src/lib/lifecycle.ts`** : le calendrier du départ (quand relancer, fermer, supprimer).
- **`src/lib/handoff.ts`** : qui a la main sur un dossier, son échéance, et quand relancer ou alerter.

Les pages et les actions serveur ne font qu'appliquer ces règles. Un bouton n'apparaît que si l'action est permise, et **le serveur revérifie la règle avant d'écrire**. 24 tests unitaires (`npm test`).

```
Envoyée ──(Admin : prendre en charge)──► En cours ──(Admin : valider)──► Validée → compte créé
   │                                       │  ▲
   │                                       │  └──(Admin/IT : reprendre)──┐
   └──────(Admin/IT : mettre en pause)─────┴──► En pause ────────────────┘
                                           └──(Admin : refuser)──► Refusée
```

### Modèle de données

`User` (5 rôles) · `AccountRequest` (la demande) · `RequestEvent` (l'historique) · `Closure` (le départ) · `Notification`.

### Robustesse

- **Concurrence** : une mise à jour n'est appliquée que si l'état n'a pas changé depuis sa lecture. Deux personnes qui agissent en même temps ne s'écrasent pas.
- **Idempotence** : chaque échéance (relance, alerte, rappel, fermeture, suppression) n'est exécutée qu'une fois, même si la tâche tourne plusieurs fois.
- **Transactions** : chaque changement d'état, son historique et ses notifications sont enregistrés ensemble, ou pas du tout.

## 5. Accessibilité

### Ce que nous avons fait

| Critère | Mise en œuvre |
|---|---|
| Clavier | Lien d'évitement « Aller au contenu principal » en premier ; focus toujours visible (anneau cobalt de 2 px détaché du contrôle) ; aucun piège clavier. |
| Lecteur d'écran | Langue de la page (`fr`, `en`, `ar`) et sens de lecture (`dir="rtl"` en arabe) ; titres hiérarchisés ; repères (`header`, `nav`, `main`, `footer`) ; tableaux avec `caption` et `th scope` ; page courante en `aria-current` ; étape courante de la progression en `aria-current="step"`. |
| Changements dynamiques | Statut d'une demande en zone `aria-live` ; chargements en `role="status"` ; erreurs en `role="alert"`. |
| Formulaires | Étiquettes associées, champs obligatoires signalés en texte, `aria-invalid` et `aria-describedby` sur les champs en erreur, récapitulatif des erreurs qui reçoit le focus avec un lien vers chaque champ. Bouton « Afficher le mot de passe » (`aria-pressed`) pour éviter les erreurs de saisie. |
| Couleur | Le sens n'est jamais porté par la couleur seule : chaque statut est écrit en toutes lettres (WCAG 1.4.1). Contrastes AA (4,5:1 minimum), en mode clair comme en mode sombre. |
| Boutons répétés | Nom accessible complet : « Annuler le départ de Bruno Bientôt », « Marquer comme terminée : Lire la charte informatique ». |
| Mise à jour automatique | Rafraîchissement sans voler le focus ni effacer une saisie (vérifié : texte et focus conservés après 8 rafraîchissements), et bouton « Suspendre » (WCAG 2.2.2). |
| Mouvement | Animations désactivées si l'utilisateur le demande (`prefers-reduced-motion`). |
| Compréhension | Mode **Lecture facile** (FALC) : textes réécrits pour le parcours du nouvel arrivant, pictogrammes, texte plus grand et plus espacé (voir partie 2). |
| Sobriété | Peu de texte à l'écran : pas de phrase d'explication sous les titres, les cartes parlent par une icône, un chiffre et un mot. Les explications sont dans ce rapport, le README et la vidéo ; seule la *lecture facile* ajoute des consignes simples, pour qui en a besoin. Cartes en relief sur un fond sable (ombre en couches), texte de 14 px, cibles de 40 px sur ordinateur et 44 px sur téléphone, bien au-delà du minimum de 24 px (WCAG 2.5.8). Les champs passent à 16 px sur téléphone pour éviter le zoom automatique. |
| Zoom / mobile | Testé de 320 px (petit téléphone) à 1440 px (grand écran) en français et en arabe : aucun défilement horizontal à 320 px de large (équivalent zoom 400 %, WCAG 1.4.10) ; les tableaux défilent dans leur propre zone. |

### Ce que nous avons mesuré

- **axe-core, WCAG 2.2 AA** : **0 violation sur 54 pages** (18 pages × français, anglais, arabe), avec 5 rôles différents, y compris le formulaire avec ses erreurs affichées, et cela **dans les trois modes** : clair, sombre et lecture facile (`COLOR_SCHEME=dark`, `EASY=on`). Rejouable avec `npm run audit:a11y` → [`docs/a11y/rapport-axe.md`](docs/a11y/rapport-axe.md).
- **Lighthouse** : **Accessibilité 100**, Bonnes pratiques 100, SEO 100 sur les pages publiques → [`docs/a11y/lighthouse.md`](docs/a11y/lighthouse.md).
- **Tests manuels au clavier** : connexion, création de demande, actions, accueil, départ.

**Défaut trouvé et corrigé pendant l'audit** : à 320 px, la page *Départs* débordait à 708 px. Un texte réservé aux lecteurs d'écran, positionné en absolu, sortait de la zone de défilement du tableau.

![Formulaire avec erreurs accessibles](docs/captures/05-formulaire-erreurs-accessibles.png)

## 6. Données personnelles (RGPD) et sécurité

- **Minimisation** : deux durées de conservation seulement, expliquées en une phrase chacune.
- **Suppression réelle** : à la fin de la conservation, le nom, l'e-mail, le poste et les notifications personnelles sont effacés. Seule une trace anonyme (dates, statuts) reste pour l'historique, et la notification de suppression ne contient volontairement pas le nom.
- **Accès coupé immédiatement** : un compte fermé perd l'accès même si sa session est encore ouverte. Chaque page relit le compte en base.
- **Un espace par personne** : chacun se connecte avec son propre mot de passe, que personne d'autre ne connaît (pas même l'administrateur). Chaque rôle n'a que ses propres pages : un collaborateur qui tape `/comptes` ou `/departs` est renvoyé vers son tableau de bord, vérification faite par le serveur.
- **Mots de passe** : hachés avec scrypt et un sel aléatoire (module `crypto` de Node, sans dépendance). Message d'erreur identique que l'adresse existe ou non, temps de réponse égal, verrouillage 15 minutes après 5 échecs.
- **Activation et réinitialisation** : lien personnel à usage unique, valable 7 jours, sans fuite vers d'autres sites (`Referrer-Policy: no-referrer`). L'administrateur ne se connecte jamais « à la place » de quelqu'un : depuis la page *Comptes*, il crée un lien de réinitialisation à transmettre.
- **Session** : JWT signé (HS256) dans un cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production, valable 8 h. Il ne contient que l'identifiant et le rôle.
- **Autorisations** : vérifiées côté serveur à chaque page et chaque action. Un collaborateur qui ouvre la demande d'un autre obtient une page 404.
- **Tâche automatique** : protégée par un secret (`CRON_SECRET`), comparé en temps constant.

![Lien d'activation affiché après validation](docs/captures/10-lien-activation.png)
![Le nouvel arrivant choisit son mot de passe](docs/captures/11-activation.png)
![Départs et échéances RGPD](docs/captures/07-departs-rgpd.png)

## 7. Qualité et organisation

- **GitHub** : une branche et une Pull Request par étape, chacune avec un objectif, la liste des changements et les vérifications faites. Le déploiement de prévisualisation Vercel est contrôlé avant chaque fusion.
  1. Initialisation (Next.js, Tailwind, Prisma)
  2. Base de données et données de démonstration — [PR #1](https://github.com/24257q/jour1-dernier-jour/pull/1)
  3. Connexion par rôle — [PR #2](https://github.com/24257q/jour1-dernier-jour/pull/2)
  4. Demandes et suivi en temps réel — [PR #3](https://github.com/24257q/jour1-dernier-jour/pull/3)
  5. Accueil et départ RGPD — [PR #4](https://github.com/24257q/jour1-dernier-jour/pull/4)
  6. Audit d'accessibilité, page « Nos choix », rapport — [PR #5](https://github.com/24257q/jour1-dernier-jour/pull/5)
  7. Comptes personnels avec mot de passe, nouvelle identité visuelle — [PR #6](https://github.com/24257q/jour1-dernier-jour/pull/6), [PR #7](https://github.com/24257q/jour1-dernier-jour/pull/7)
  8. Trois langues (français, anglais, arabe de droite à gauche) et refonte du design — [PR #8](https://github.com/24257q/jour1-dernier-jour/pull/8)
  9. Finitions : retrait des textes de démonstration, lignes de tableau cliquables, affichage du mot de passe, adaptation à toutes les tailles d'écran — [PR #9](https://github.com/24257q/jour1-dernier-jour/pull/9), [PR #10](https://github.com/24257q/jour1-dernier-jour/pull/10)
  10. Mode sombre et police de titres — [PR #11](https://github.com/24257q/jour1-dernier-jour/pull/11)
  11. « Qui a la main ? » : échéances, relances et alertes automatiques, fuseaux horaires — [PR #15](https://github.com/24257q/jour1-dernier-jour/pull/15)
  12. Lecture facile (FALC) et menu *Affichage*
- **Tests** :
  - 24 tests unitaires (règles métier, relances et mots de passe) ;
  - 25 vérifications de sécurité de bout en bout (accès anonyme, accès hors de son rôle, verrouillage, activation, lien à usage unique) ;
  - scénarios de bout en bout dans un vrai navigateur (Playwright), jusqu'à 5 utilisateurs simultanés ;
  - audit d'accessibilité automatisé.
- **Déploiement continu** : chaque fusion sur `main` est en ligne en moins d'une minute, migrations de base comprises.

## 8. Limites et pistes

Nous préférons les dire clairement :

- **Mot de passe commun aux comptes de démonstration**, pour que le jury teste chaque rôle. Les comptes créés pendant la démonstration ont leur propre mot de passe. En production, nous brancherions l'annuaire de l'entreprise (SSO / Microsoft Entra ID, avec double authentification).
- **Pas d'envoi d'e-mails** : les liens d'activation sont copiés et transmis par les RH, et les notifications restent dans l'application. Un envoi réel passerait par la messagerie de l'entreprise (Microsoft 365), branchée à l'étape « Valider et créer le compte » ; nous ne l'avons pas lié à une boîte personnelle pour que le jury puisse tout tester.
- **Compte créé dans notre application**, pas dans les systèmes réels (Active Directory, Microsoft 365). L'étape « Valider et créer le compte » est l'endroit où brancher ces appels.
- **Anonymisation** : les notifications reçues *par les autres* avant la suppression (« Compte fermé : Paul Partant ») gardent le nom. Une version suivante les anonymiserait aussi.
- **Plan gratuit Vercel** : la tâche automatique ne passe qu'une fois par jour. C'est suffisant pour des échéances exprimées en jours.
- **Délais en jours calendaires** : les week-ends et jours fériés de chaque pays ne sont pas encore décomptés. Le fuseau de chacun est connu, c'est la prochaine étape.
- **Lecture facile** : elle couvre le parcours du nouvel arrivant, pas encore les écrans des RH et des administrateurs. Les textes FALC devraient idéalement être relus par des personnes concernées, comme le prévoit la démarche FALC.
- **Traductions** : l'interface est en français, anglais et arabe, mais les données saisies (postes, services, motifs) restent dans la langue de celui qui les écrit. Les anciennes notifications, créées avant l'ajout des langues, restent en français.

## 9. Vision : une plateforme multi-entreprises

Le défi est posé pour FläktGroup, et l'application y répond telle quelle. Mais le problème (« il est vite arrivé qu'une étape soit oubliée ») existe dans toutes les entreprises. Voici comment nous ouvririons l'application à plusieurs sociétés, en nous appuyant sur ce que font les logiciels RH du marché et sur les recommandations publiées par AWS et Microsoft.

### Une organisation par entreprise

Chaque entreprise devient une **organisation**, avec son propre espace : `flaktgroup.jour1.app`, `autre-societe.jour1.app`. C'est le modèle de BambooHR, où chaque client a son sous-domaine et sa page de connexion. Le premier inscrit d'une société en devient l'administrateur et invite les RH, l'informatique et les managers. Les rôles, le parcours et « Qui a la main ? » restent exactement ceux d'aujourd'hui, mais à l'intérieur de chaque organisation.

### Des données strictement séparées

AWS décrit trois façons d'isoler les clients d'un logiciel partagé :

| Modèle | Principe | Pour qui |
|---|---|---|
| *Silo* | une base de données par entreprise | les grands comptes aux exigences fortes |
| *Pool* | une base commune, chaque ligne porte le numéro de son entreprise | les PME, au coût le plus bas |
| *Bridge* | un mélange des deux | le choix le plus courant |

Nous partirions du modèle *pool*, avec deux protections :

1. **Dans le code** : chaque table reçoit un `organizationId`. Chaque page vérifie déjà la personne connectée (`src/lib/dal.ts`) et toutes les requêtes passent par un seul client Prisma (`src/lib/prisma.ts`). Une extension de ce client ajouterait automatiquement le filtre sur l'organisation de la personne connectée.
2. **Dans la base elle-même** : la *Row-Level Security* de PostgreSQL refuse de renvoyer une ligne d'une autre organisation, même si un développeur oublie un filtre. AWS la recommande précisément pour ce modèle.

Un grand client qui l'exige pourrait ensuite avoir sa propre base (modèle *bridge*) sans changer le code de l'application.

### Brancher l'annuaire de l'entreprise (SSO et SCIM)

C'est l'étape qui rend « Jour 1 → Dernier jour » vraiment automatique dans une grande entreprise comme FläktGroup :

- **Connexion unique (SSO)** avec Microsoft Entra ID ou Okta : plus de mot de passe propre à l'application, et la double authentification de l'entreprise s'applique.
- **Provisionnement SCIM**, le standard que parlent Entra ID et Okta :
  - quand un salarié est ajouté dans l'annuaire, sa demande de compte arrive chez nous ;
  - quand il quitte l'entreprise, l'annuaire envoie `active = false`, et notre parcours de départ démarre (fermeture, conservation, rappels, effacement RGPD).

L'annuaire reste la source de vérité. Notre application devient la couche qui **suit chaque étape humaine** autour de lui : qui doit agir, depuis quand, et qui relancer.

### Des réglages par entreprise

Chaque organisation choisirait ses propres valeurs, aujourd'hui fixées dans le code :

- les délais de « Qui a la main ? » (`STAGE_DAYS` dans `src/lib/handoff.ts`) ;
- les étapes de l'accueil et le matériel proposé ;
- la durée de conservation des données après un départ ;
- les langues, le logo et la couleur principale.

Les jours fériés de chaque pays seraient décomptés des délais.

### Une feuille de route en trois étapes

| Étape | Contenu | Prérequis |
|---|---|---|
| 1 | Organisations, `organizationId` sur toutes les tables, Row-Level Security, inscription « Créer l'espace de mon entreprise », invitations, espace d'essai avec données fictives | aucun |
| 2 | Un sous-domaine par entreprise | un nom de domaine propre (les sous-domaines génériques ne sont pas possibles sur `vercel.app`) |
| 3 | SSO et SCIM (Entra ID, Okta), réglages par entreprise, facturation par salarié actif | étape 1 |

L'architecture actuelle s'y prête :

- un seul client de base de données et une seule vérification de session ;
- des règles métier pures et testées (`handoff.ts`, `lifecycle.ts`) ;
- des traductions séparées du code ;
- une base PostgreSQL qui offre déjà la Row-Level Security.

### Sources

- AWS : [SaaS Tenant Isolation Strategies](https://docs.aws.amazon.com/whitepapers/latest/saas-tenant-isolation-strategies/saas-tenant-isolation-strategies.html), [modèle *pool*](https://docs.aws.amazon.com/whitepapers/latest/saas-tenant-isolation-strategies/pool-isolation.html), [modèle *bridge*](https://docs.aws.amazon.com/whitepapers/latest/saas-tenant-isolation-strategies/the-bridge-model.html), [Row-Level Security pour PostgreSQL multi-locataire](https://docs.aws.amazon.com/prescriptive-guidance/latest/saas-multitenant-managed-postgresql/rls.html), [isolation des données avec la RLS](https://aws.amazon.com/blogs/database/multi-tenant-data-isolation-with-postgresql-row-level-security)
- Microsoft Learn : [Provisionner des utilisateurs avec SCIM](https://learn.microsoft.com/en-us/Entra/Identity/app-provisioning/use-scim-to-provision-users-and-groups), [fonctionnement du provisionnement](https://learn.microsoft.com/en-us/entra/identity/app-provisioning/how-provisioning-works)
- Okta : [guide d'intégration SCIM](https://support.okta.com/help/s/article/office365-scim-integration-guide)
- BambooHR : [SSO par entreprise](https://partners.bamboohr.com/sso-openid-connect/)
- Vercel : [Platforms Starter Kit](https://vercel.com/templates/next.js/platforms-starter-kit) (un sous-domaine par client avec Next.js)

---

![Accueil en arabe, de droite à gauche](docs/captures/12-accueil-arabe.png)
![Espace collaborateur en anglais](docs/captures/14-espace-collaborateur-anglais.png)
![Mode sombre](docs/captures/16-mode-sombre.png)
![Lecture facile en arabe, sur téléphone](docs/captures/20-lecture-facile-arabe-mobile.png)

*Captures d'écran complètes dans [`docs/captures/`](docs/captures/).*
