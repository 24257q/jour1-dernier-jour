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
      "Audit axe-core (WCAG 2.2 AA) sur 15 pages et 5 rôles : 0 violation.",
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
      "Les pages s'affichent tout de suite : seules les parties qui lisent la base de données se chargent ensuite.",
    ],
  },
];

export default function ChoicesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Nos choix de conception</h1>
      <p className="mt-3 text-lg text-muted">
        Le défi : rendre visible chaque étape de la vie d&apos;un compte, sans oublier
        personne. Voici comment nous y avons répondu.
      </p>

      <nav aria-labelledby="sommaire-title" className="mt-8 rounded-lg border border-border p-5">
        <h2 id="sommaire-title" className="font-semibold">
          Sommaire
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-primary underline underline-offset-2">
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="mt-10 scroll-mt-6">
          <h2 id={`${s.id}-title`} className="text-2xl font-semibold">
            {s.title}
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            {s.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-12">
        <Link
          href="/login"
          className="inline-block rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90"
        >
          Essayer la démonstration
        </Link>
      </p>
    </div>
  );
}
