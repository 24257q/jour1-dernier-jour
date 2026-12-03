# Jour 1 → Dernier jour

Projet réalisé pour la **Nuit de l'Info**, défi **FläktGroup** (thème : Ergonomie / Accessibilité).

L'application suit le **cycle de vie complet d'un compte utilisateur**, de la demande d'accès jusqu'à la fermeture. Plusieurs acteurs y interviennent (RH, IT, manager, administrateur) et chaque étape reste visible.

## Éléments attendus par le défi

| # | Élément | Statut |
|---|---|---|
| 1 | Arrivée en plusieurs étapes : demande validée par un autre rôle (acceptée / refusée / en attente / en pause) | ⏳ |
| 2 | Suivi en temps réel de la demande | ⏳ |
| 3 | Récapitulatif d'activation et onboarding guidé | ⏳ |
| 4 | Départ maîtrisé : fermeture planifiée, durée de conservation, rappel avant suppression (RGPD) | ⏳ |
| 5 | Parcours accessible : clavier, lecteur d'écran, contrastes | ⏳ |
| 6 | Explication des choix de conception | ⏳ |

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS
- Prisma + PostgreSQL
- Déploiement : Vercel

## Lancer le projet en local

Prérequis : Node.js 20+ et une base PostgreSQL.

```bash
cp .env.example .env      # puis renseigner DATABASE_URL
npm install               # génère aussi le client Prisma
npm run db:migrate        # crée les tables
npm run dev               # http://localhost:3000
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | Vérification ESLint |
| `npm run db:migrate` | Migrations Prisma (dev) |
| `npm run db:deploy` | Migrations Prisma (production) |
| `npm run db:seed` | Données de démonstration |

## Choix de conception

*(À compléter au fil du projet : voir élément 6 du défi.)*
