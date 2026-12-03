# Jour 1 → Dernier jour

Projet réalisé pour la **Nuit de l'Info**, défi **FläktGroup** (thème : Ergonomie / Accessibilité).

**Démo : https://jour1-dernier-jour.vercel.app** · **Rapport : [RAPPORT.md](RAPPORT.md)**

L'application suit le **cycle de vie complet d'un compte utilisateur**, de la demande d'accès jusqu'à la fermeture. Plusieurs acteurs y interviennent (RH, IT, manager, administrateur) et chaque étape reste visible.

## Éléments attendus par le défi

| # | Élément | Statut |
|---|---|---|
| 1 | Arrivée en plusieurs étapes : demande validée par un autre rôle (acceptée / refusée / en attente / en pause) | ✅ |
| 2 | Suivi en temps réel de la demande | ✅ |
| 3 | Récapitulatif d'activation et onboarding guidé | ✅ |
| 4 | Départ maîtrisé : fermeture planifiée, durée de conservation, rappel avant suppression (RGPD) | ✅ |
| 5 | Parcours accessible : clavier, lecteur d'écran, contrastes | ✅ 0 violation axe (WCAG 2.2 AA), Lighthouse 100 |
| 6 | Explication des choix de conception | ✅ page `/choix` et [RAPPORT.md](RAPPORT.md) |

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS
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

La page `/login` propose un compte par rôle, sans mot de passe, pour que le jury puisse tester chaque acteur en un clic. Si la base est vide, un bouton permet de créer les données de démonstration.

| Rôle | Compte | Ce qu'il fait |
|---|---|---|
| Ressources humaines | Hugo RH | Demande la création des comptes, planifie les départs |
| Administrateur | Alice Admin | Valide, refuse ou met en pause les demandes |
| Informatique | Inès IT | Prépare le matériel, peut suspendre une demande (budget) |
| Manager | Marc Manager | Reçoit le récapitulatif d'activation et les rappels |
| Collaborateur | Yanis Nouveau | Nouvel arrivant à mi-parcours de son accueil |
| Collaborateur | Paul Partant, Bruno Bientôt | Départ planifié (dans 7 et 2 jours) |
| Collaborateur | Emma Employée | En poste, accueil terminé |

Deux comptes déjà fermés (Claire Ancienne, Denis Expiré) servent à démontrer le rappel avant suppression et la suppression RGPD : connecté en Admin, page **Départs**, bouton **Exécuter les échéances maintenant**. L'admin peut aussi **réinitialiser la démo** depuis son tableau de bord.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | Vérification ESLint |
| `npm test` | Tests des règles métier (demandes et départs) |
| `npm run audit:a11y [URL]` | Audit d'accessibilité axe-core sur 15 pages (application lancée) |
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
