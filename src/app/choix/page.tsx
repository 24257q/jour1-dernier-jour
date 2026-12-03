import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Nos choix de conception – Jour 1 – Dernier jour" };

const sections = [
  {
    id: "parcours",
    title: "Un parcours, pas un formulaire",
    points: [
      "Chaque compte suit un cycle de vie unique : demande, validation, activation, accueil, départ, suppression.",
      "Les règles « qui peut faire quoi, et quand » tiennent dans une seule machine à états, couverte par des tests. Un bouton n'apparaît que si l'action est permise, et le serveur revérifie avant d'écrire.",
      "Chaque rôle ne voit que ce qui le concerne : le RH demande, l'administrateur décide, l'IT prépare le matériel, le manager est tenu informé, le collaborateur suit son propre parcours.",
    ],
  },
  {
    id: "espaces",
    title: "Un espace par personne",
    points: [
      "Chacun se connecte avec son adresse et son propre mot de passe. Personne d'autre ne le connaît, pas même l'administrateur.",
      "Le nouveau collaborateur choisit son mot de passe grâce à un lien d'activation personnel, valable 7 jours et utilisable une seule fois.",
      "Chaque rôle a son propre espace et sa propre navigation. Une page qui n'appartient pas à ce rôle est refusée par le serveur, même en tapant son adresse.",
      "Les mots de passe sont hachés (scrypt, avec sel). Après 5 essais incorrects, le compte est verrouillé 15 minutes. Le message d'erreur ne révèle jamais si une adresse existe.",
      "L'administrateur ne se connecte jamais à la place de quelqu'un : il voit l'état de tous les comptes et peut envoyer un lien de réinitialisation.",
    ],
  },
  {
    id: "oubli",
    title: "Aucune étape oubliée",
    points: [
      "Chaque changement d'état est inscrit dans un historique : qui, quoi, quand et pourquoi.",
      "Refuser ou mettre en pause exige un motif écrit, visible de tous les acteurs.",
      "Chaque étape prévient les bonnes personnes. Les rappels avant fermeture (3 jours) et avant suppression (7 jours) partent automatiquement, chaque jour.",
      "Deux personnes qui agissent en même temps ne peuvent pas écraser le travail l'une de l'autre.",
    ],
  },
  {
    id: "temps-reel",
    title: "Un suivi en temps réel, mais maîtrisé",
    points: [
      "La page de suivi se met à jour toute seule toutes les 5 secondes, seulement quand l'onglet est visible.",
      "Le statut est annoncé par les lecteurs d'écran (zone aria-live), sans voler le focus ni effacer une saisie en cours.",
      "Un bouton permet de suspendre la mise à jour automatique (critère WCAG 2.2.2).",
    ],
  },
  {
    id: "accessibilite",
    title: "Accessible par défaut",
    points: [
      "Tout se fait au clavier : lien d'évitement en premier, focus toujours visible, ordre de tabulation logique.",
      "Le sens n'est jamais porté par la couleur seule : chaque statut est écrit en toutes lettres.",
      "Contrastes au niveau AA (4,5:1 minimum) pour tous les textes.",
      "Formulaires : étiquettes explicites, champs obligatoires annoncés, erreurs reliées aux champs et récapitulées en haut du formulaire, qui reçoit le focus.",
      "Structure sémantique : titres hiérarchisés, tableaux avec en-têtes, listes, repères de navigation, page courante signalée.",
      "Audit axe-core (WCAG 2.2 AA) sur 19 pages et 5 rôles : 0 violation.",
    ],
  },
  {
    id: "rgpd",
    title: "Un départ respectueux des données (RGPD)",
    points: [
      "Deux durées de conservation seulement, expliquées en une phrase : standard (30 jours) ou longue (90 jours).",
      "La boîte mail reste surveillée pendant la conservation, puis les données personnelles sont réellement effacées : nom, e-mail, poste, notifications.",
      "Seule une trace anonyme (dates et statuts) est gardée pour l'historique.",
      "Un compte fermé perd l'accès immédiatement, même avec une session encore ouverte.",
      "La session ne contient que l'identifiant et le rôle, dans un cookie signé et inaccessible au JavaScript.",
    ],
  },
  {
    id: "sobriete",
    title: "Sobre et simple",
    points: [
      "Notifications dans l'application plutôt que des e-mails : rien à configurer, tout est visible au même endroit.",
      "Pas de bibliothèque d'interface lourde : des composants HTML natifs (boutons, cases, listes de choix), accessibles par nature.",
      "Une identité inspirée de l'univers de FläktGroup, l'air et ses conduits : une « ligne de vie » relie les étapes, comme un flux. Le jaune est réservé à ce qui demande l'attention : l'étape actuelle et le focus clavier.",
      "Les pages s'affichent tout de suite : seules les parties qui lisent la base de données se chargent ensuite.",
    ],
  },
];

export default function ChoicesPage() {
  return (
    <div className="page">
      <h1 className="page-title max-w-3xl">Nos choix de conception</h1>
      <p className="lede">
        Le défi : rendre visible chaque étape de la vie d&apos;un compte, sans oublier
        personne. Voici comment nous y avons répondu.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-16">
        <nav aria-labelledby="sommaire-title" className="lg:sticky lg:top-6 lg:self-start">
          <h2 id="sommaire-title" className="font-semibold">
            Sommaire
          </h2>
          <ol className="mt-3 space-y-2 border-l-2 border-border">
            {sections.map((s) => (
              <li key={s.id} className="-ml-0.5 border-l-2 border-transparent pl-4 hover:border-primary">
                <a href={`#${s.id}`} className="text-muted hover:text-ink hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-2xl">
          {sections.map((s, i) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-title`}
              className={`scroll-mt-6 ${i > 0 ? "mt-12 border-t border-border pt-10" : ""}`}
            >
              <h2 id={`${s.id}-title`} className="text-2xl font-bold tracking-tight">
                {s.title}
              </h2>
              <ul className="mt-5 space-y-3">
                {s.points.map((p) => (
                  <li key={p} className="relative pl-6">
                    <span aria-hidden="true" className="absolute left-0 top-[0.7em] h-[3px] w-3 rounded bg-primary" />
                    {p}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <p className="mt-14">
            <Link href="/login" className="btn btn-primary">
              Essayer la démonstration
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
