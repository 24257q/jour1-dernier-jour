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
| 6 | Explication des choix de conception | ✅ [RAPPORT.md](RAPPORT.md) (l'application elle-même ne contient aucun texte de démonstration) |
| + | Trois langues : français, anglais, arabe (de droite à gauche) | ✅ sélecteur dans l'en-tête, choix mémorisé |

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS, police Readex Pro (latin et arabe), icônes Lucide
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

Le site n'affiche ni cette liste de comptes ni le mot de passe : ces informations ne figurent que dans ce fichier et dans le rapport.

Les nouveaux comptes (créés à la validation d'une demande) n'ont pas de mot de passe : le collaborateur le choisit grâce à son **lien d'activation** personnel, affiché aux RH et à l'admin sur la page de la demande. L'admin peut créer un lien de réinitialisation depuis **Comptes**.

### Envoi du lien par e-mail

À la validation d'une demande, le lien d'activation part **par e-mail** : à l'adresse personnelle saisie par les RH dans la demande (champ facultatif « E-mail personnel », utile avant que la boîte professionnelle existe), sinon à l'adresse professionnelle. Le lien de réinitialisation créé par l'admin part à l'adresse du compte. L'e-mail est écrit dans la langue de la personne qui valide (français, anglais ou arabe).

La page de la demande indique si l'envoi a réussi, et propose **Renvoyer le lien par e-mail**. Le lien reste aussi affiché avec un bouton *Copier*, en secours.

Configuration (Vercel → Settings → Environment Variables, puis redéployer) : `SMTP_HOST`, `SMTP_PORT` (465 en TLS ou 587), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` et, conseillé, `APP_URL` (adresse publique du site). Avec Gmail : `smtp.gmail.com`, port 465, et un **mot de passe d'application** (compte Google → Sécurité → Validation en deux étapes → Mots de passe des applications), jamais le mot de passe du compte. Sans ces variables, rien n'est envoyé et la page l'indique.

### Mode sombre

Un bouton lune / soleil dans l'en-tête bascule entre mode clair et mode sombre ; le choix est mémorisé dans le navigateur. À la première visite, le site suit le réglage du système. Les deux modes passent l'audit d'accessibilité (contrastes AA).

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
