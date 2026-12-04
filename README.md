# Jour 1 → Dernier jour

Projet réalisé pour la **Nuit de l'Info 2026**, sujet **le musée des réussites de l'Humanité (2006–2046)**, avec le défi transversal **FläktGroup** (thème : Ergonomie / Accessibilité).

L'application gère le compte de chaque membre de l'équipe du musée (guides-conférenciers, commissaires d'exposition, médiateurs numériques…), de la demande d'accès au départ.

**Démo : https://jour1-dernier-jour.vercel.app** · **Rapport : [RAPPORT.md](RAPPORT.md)**

## Accès pour le jury

| | |
|---|---|
| 🌐 **Application** | https://jour1-dernier-jour.vercel.app |
| 🎬 **Vidéo (1 min 37)** | [docs/video/jour1-dernier-jour.mp4](docs/video/jour1-dernier-jour.mp4) : le parcours complet, de la demande à la fermeture |
| 📄 **Rapport** | [RAPPORT.md](RAPPORT.md) |

| Rôle | E-mail | À essayer |
|---|---|---|
| 🛡️ Administrateur | `admin@demo.fr` | Valider une demande, copier le lien d'activation, page **Départs** → *Exécuter les échéances maintenant* |
| 🧑‍💼 Ressources humaines | `rh@demo.fr` | Créer une demande, planifier un départ |
| 💻 Informatique | `it@demo.fr` | Traiter ou suspendre une demande |
| 👥 Manager | `manager@demo.fr` | Suivre l'équipe |
| 🙋 Utilisateur | `yanis@demo.fr` | Parcours d'accueil, *Lecture facile* (menu **Affichage**) |

🔑 **Mot de passe** : le même pour tous ces comptes. Il est donné au jury dans notre rendu de la Nuit de l'Info, et n'est publié ni sur ce dépôt ni sur le site. Ce dépôt est public : un mot de passe administrateur écrit ici serait lisible par tout le monde, et donc par n'importe qui sur la démonstration.

> Cinq essais de connexion ratés verrouillent un compte pendant 15 minutes (protection contre les attaques par force brute).

**Parcours conseillé (2 min)** : `rh@demo.fr` crée une demande → `admin@demo.fr` la valide et copie le lien d'activation → ce lien, ouvert dans une fenêtre privée, active le compte → `rh@demo.fr` planifie le départ (date du jour) → `admin@demo.fr`, page **Départs**, *Exécuter les échéances maintenant* : le compte est fermé.

L'application suit le **cycle de vie complet d'un compte utilisateur**, de la demande d'accès jusqu'à la fermeture. Plusieurs acteurs y interviennent (RH, IT, manager, administrateur) et chaque étape reste visible.

## Éléments attendus par le défi

| # | Élément | Statut |
|---|---|---|
| 1 | Arrivée en plusieurs étapes : demande validée par un autre rôle (acceptée / refusée / en attente / en pause) | ✅ |
| 2 | Suivi en temps réel de la demande | ✅ |
| 3 | Récapitulatif d'activation et onboarding guidé | ✅ |
| 4 | Départ maîtrisé : fermeture planifiée, durée de conservation, rappel avant suppression (RGPD) | ✅ |
| 5 | Parcours accessible : clavier, lecteur d'écran, contrastes | ✅ 0 violation axe (WCAG 2.2 AA), Lighthouse 100 |
| 6 | Explication des choix de conception | ✅ [RAPPORT.md](RAPPORT.md) (l'application elle-même ne contient aucun texte de démonstration) |
| + | Trois langues : français, anglais, arabe (de droite à gauche) | ✅ sélecteur dans l'en-tête, choix mémorisé |
| + | « Qui a la main ? » : une personne, une action, une échéance par dossier ; relance puis alerte automatiques ; heure locale de chacun | ✅ tableau de bord, liste et page de chaque demande |
| + | Lecture facile (FALC) : textes simplifiés du parcours du nouvel arrivant, pictogrammes, texte plus grand | ✅ interrupteur sur les pages concernées et menu *Affichage* |
| + | Vision : ouvrir l'application à plusieurs entreprises (données isolées, SSO et SCIM avec Entra ID et Okta) | 📄 [RAPPORT.md, partie 9](RAPPORT.md#9-vision--une-plateforme-multi-entreprises) |

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS, polices Geist et Geist Mono (latin, chiffres) et IBM Plex Sans Arabic (arabe), icônes Lucide
- Interface épurée : cartes en relief sur fond sable, très peu de texte ; les explications sont dans ce README, le rapport et la vidéo
- Internationalisation maison : dictionnaires `src/i18n/dictionaries/{fr,en,ar}.ts`, segment `[lang]` réécrit par `src/proxy.ts` (adresses sans préfixe, langue dans le cookie `lang` ; `/ar/...` choisit l'arabe)
- Prisma + PostgreSQL
- Déploiement : Vercel

## Lancer le projet en local

Prérequis : Node.js 20+ et une base PostgreSQL.

```bash
cp .env.example .env      # puis renseigner DATABASE_URL, SESSION_SECRET et CRON_SECRET
npm install               # génère aussi le client Prisma
npm run db:migrate        # crée les tables
npm run db:seed           # comptes et demandes de démonstration
npm run dev               # http://localhost:3000
```

## Comptes de démonstration

Chaque personne se connecte avec son adresse e-mail et son propre mot de passe. Les comptes de démonstration partagent le mot de passe défini par la variable `DEMO_PASSWORD` (en local, sans variable : `demo-local-2026`). En production, c'est la valeur que vous avez saisie dans Vercel (Settings → Environment Variables → `DEMO_PASSWORD`) : elle n'apparaît ni sur le site ni dans le code. Pour la changer : modifier la variable puis redéployer. Pour remettre les données de démonstration à zéro : `npm run db:seed` avec la `DATABASE_URL` de production.

| E-mail | Personne | Rôle | Ce qu'on peut tester |
|---|---|---|---|
| `admin@demo.fr` | Alice Admin | Administrateur | Valider ou refuser les demandes, gérer les comptes, voir les départs |
| `rh@demo.fr` | Hugo RH | Ressources humaines | Créer une demande d'accès, planifier un départ |
| `it@demo.fr` | Inès IT | Informatique | Traiter les demandes (prise en charge, validation) |
| `manager@demo.fr` | Marc Manager | Manager | Suivre l'arrivée de son équipe, recevoir le récapitulatif |
| `yanis@demo.fr` | Yanis Nouveau | Nouvel arrivant | Parcours d'accueil en 5 étapes |
| `emma@demo.fr` | Emma Employée | Collaboratrice | Espace d'un collaborateur en poste |
| `paul@demo.fr` | Paul Partant | Départ planifié | Voir la fermeture prévue de son compte |
| `bruno@demo.fr` | Bruno Bientôt | Départ planifié | Compte fermé dans 2 jours |

Les autres adresses des données de démonstration ne servent pas à se connecter :

- `lea@demo.fr` (Léa Arrivée) : compte pas encore activé ; on l'active avec son lien d'activation, affiché sur la page de sa demande ;
- `nora@demo.fr` et `samir@demo.fr` : demandes en cours, sans compte pour l'instant ;
- `claire@demo.fr` et `denis@demo.fr` : comptes fermés.

### Le reste de l'entreprise

Pour que l'application ressemble à une vraie entreprise, les données de démonstration comptent aussi une trentaine de personnes réparties sur sept sites (Paris, Stockholm, Nouakchott, Casablanca, Dubaï, Bangalore, Montréal), dans huit services, avec chaque fuseau horaire. On y trouve une demande à chaque étape (envoyée, en cours, en pause, validée, refusée, dans les délais ou en retard), des nouveaux arrivants à différents moments de leur accueil, un compte en attente d'activation et un départ à chaque étape (planifié, fermé, données supprimées, annulé).

Comptes de connexion supplémentaires (même mot de passe de démonstration) : `aicha@demo.fr` (RH, Nouakchott), `sofia@demo.fr` (manager R&D, Stockholm), `karim@demo.fr` (manager Production, Casablanca).

Ces données sont créées par `src/lib/demo-population.ts` : avec `npm run db:seed`, et à chaque déploiement Vercel si elles manquent encore (`prisma/ensure-demo-population.ts`, sans effet si elles sont déjà là).

Ordre conseillé pour une démonstration : `rh@demo.fr` (créer une demande) → `admin@demo.fr` (la valider) → lien d'activation dans une fenêtre privée → `manager@demo.fr`.

Le site n'affiche ni cette liste de comptes ni le mot de passe : ces informations ne figurent que dans ce fichier et dans le rapport.

Les nouveaux comptes (créés à la validation d'une demande) n'ont pas de mot de passe : le collaborateur le choisit grâce à son **lien d'activation** personnel, affiché aux RH et à l'admin sur la page de la demande (bouton *Copier*), à transmettre à la personne. L'admin peut créer un lien de réinitialisation depuis **Comptes**.

### Mode sombre et lecture facile

Le menu **Affichage** de l'en-tête (icône réglages) contient deux interrupteurs.

**Lecture facile** (FALC, *facile à lire et à comprendre*) : les textes du parcours du nouvel arrivant (connexion, activation, accueil, tableau de bord, départ, notifications) sont réécrits avec une idée par phrase et une phrase par ligne, des mots courants et sans abréviation ; les étapes d'accueil ont un pictogramme ; le texte est plus grand et plus espacé. Textes : `src/i18n/easy.ts`, en français, anglais et arabe. L'interrupteur est aussi sur les pages de connexion, d'activation et d'accueil.

**Mode sombre** : bascule entre mode clair et mode sombre ; le choix est mémorisé dans le navigateur. À la première visite, le site suit le réglage du système. Les trois modes (clair, sombre, lecture facile) passent l'audit d'accessibilité : `COLOR_SCHEME=dark` ou `EASY=on` avant `npm run audit:a11y`.

| Rôle | Compte | Ce qu'il fait |
|---|---|---|
| Ressources humaines | Hugo RH (`rh@demo.fr`) | Demande la création des comptes, planifie les départs |
| Administrateur | Alice Admin (`admin@demo.fr`) | Valide, refuse ou met en pause les demandes |
| Informatique | Inès IT (`it@demo.fr`) | Prépare le matériel, peut suspendre une demande (budget) |
| Manager | Marc Manager (`manager@demo.fr`) | Reçoit le récapitulatif d'activation et les rappels |
| Collaborateur | Yanis Nouveau (`yanis@demo.fr`) | Nouvel arrivant à mi-parcours de son accueil |
| Collaborateur | Paul Partant, Bruno Bientôt | Départ planifié (dans 7 et 2 jours) |
| Collaborateur | Emma Employée (`emma@demo.fr`) | En poste, accueil terminé |
| Collaborateur | Léa Arrivée | Compte validé, en attente d'activation (lien sur sa demande) |

Deux comptes déjà fermés (Claire Ancienne, Denis Expiré) servent à démontrer le rappel avant suppression et la suppression RGPD : connecté en Admin, page **Départs**, bouton **Exécuter les échéances maintenant**.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | Vérification ESLint |
| `npm test` | Tests des règles métier (demandes et départs) |
| `npm run audit:a11y [URL]` | Audit d'accessibilité axe-core sur 18 pages × 3 langues (application lancée) |
| `npm run db:migrate` | Migrations Prisma (dev) |
| `npm run db:deploy` | Migrations Prisma (production) |
| `npm run db:seed` | Données de démonstration |

## Choix de conception

### Une machine à états unique

Les règles « qui peut faire quoi, et quand » sont regroupées dans `src/lib/workflow.ts` et couvertes par des tests. Les pages et les actions serveur ne font que les appliquer : un bouton n'apparaît que si l'action est permise, et le serveur revérifie la règle avant d'écrire.

```
Envoyée ──(Admin : prendre en charge)──► En cours ──(Admin : valider)──► Validée → compte créé
   │                                       │  ▲
   │                                       │  └──(Admin/IT : reprendre)──┐
   └──────(Admin/IT : mettre en pause)─────┴──► En pause ────────────────┘
                                           └──(Admin : refuser)──► Refusée
```

### Rien n'est oublié

- Chaque changement d'état est enregistré dans un **historique** (qui, quoi, quand, pourquoi).
- Refuser ou mettre en pause **exige un motif**, visible de tous les acteurs.
- Chaque étape **notifie** les personnes concernées (RH, manager, nouvel arrivant).
- Deux personnes qui agissent en même temps ne peuvent pas écraser le travail de l'autre : la mise à jour est conditionnée à l'état lu.

### Qui a la main ?

Chaque dossier ouvert attend **une personne précise** (ou l'équipe concernée si personne n'est encore désigné), pour **une action précise**, avec **un délai** :

| Étape | Qui a la main | Délai |
|---|---|---|
| Demande envoyée | Les administrateurs | 1 jour pour la prendre en charge |
| En cours | L'administrateur qui l'a prise en charge | 2 jours pour décider |
| En pause | Celui qui l'a mise en pause (souvent l'IT) | 7 jours (matériel, budget) |
| Validée, compte pas encore activé | Le nouvel arrivant (les RH sont relancés à sa place) | 3 jours |

Délai dépassé : la tâche quotidienne relance la personne. Deux fois le délai : elle alerte aussi les RH, le manager et les administrateurs. Chaque niveau n'est envoyé qu'une fois par étape. Chacun choisit son fuseau horaire dans *Mon compte* ; quand un dossier attend quelqu'un d'un autre pays, son heure locale est affichée. Règles : `src/lib/handoff.ts` (testées).

### Suivi en temps réel

La page de suivi se rafraîchit toutes les 5 secondes, uniquement quand l'onglet est visible. Le statut est dans une zone `aria-live` : un lecteur d'écran annonce le changement sans que l'utilisateur ait à chercher.

### Un accueil guidé

À la validation, le nouvel arrivant reçoit un récapitulatif (identifiant, accès, matériel, date) et trouve un parcours en 5 étapes, construit à partir de sa demande (le matériel listé est celui demandé par les RH). Sa progression est enregistrée ; son manager est prévenu quand tout est terminé.

### Un départ conforme au RGPD

| Étape | Quand | Qui est prévenu |
|---|---|---|
| Départ planifié | Saisie par les RH | Manager, IT, collaborateur |
| Rappel avant fermeture | 3 jours avant | Manager, IT, collaborateur |
| Fermeture du compte | À la date prévue | Manager, IT, RH |
| Rappel avant suppression | 7 jours avant | Manager, IT, RH |
| Suppression des données | Fin de la conservation (30 ou 90 jours) | Manager, IT, RH |

- **Minimisation** : deux durées de conservation seulement, expliquées en une phrase chacune. La boîte mail reste surveillée pendant toute la conservation.
- **Suppression réelle** : nom, e-mail, poste, notifications personnelles sont effacés. Seule une trace anonyme (dates, statuts) reste, pour l'historique.
- **Effet immédiat** : un compte fermé perd l'accès même si sa session est encore ouverte (vérification en base à chaque page).
- **Automatique** : une tâche Vercel Cron passe chaque jour (`vercel.json`), protégée par `CRON_SECRET`. Chaque étape n'est exécutée qu'une fois, même si la tâche tourne plusieurs fois.
- Les règles de calendrier sont dans `src/lib/lifecycle.ts`, couvertes par des tests.
