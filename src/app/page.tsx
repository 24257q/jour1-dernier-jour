import Link from "next/link";

const steps = [
  {
    title: "Demande",
    text: "Une demande de création de compte est envoyée puis validée par un autre rôle.",
  },
  {
    title: "Suivi en temps réel",
    text: "Le demandeur voit à tout moment où en est sa demande : envoyée, en cours, en pause, validée.",
  },
  {
    title: "Activation",
    text: "Un récapitulatif clair (identifiant, accès, prochaines étapes) et un onboarding guidé.",
  },
  {
    title: "Départ maîtrisé",
    text: "Fermeture planifiée, durée de conservation au choix et rappel avant suppression (RGPD).",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">
        Du premier au dernier jour, aucune étape oubliée
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Une application qui suit le cycle de vie complet d&apos;un compte
        utilisateur, de la demande d&apos;accès jusqu&apos;à la fermeture, avec
        chaque acteur (RH, IT, manager, administrateur) au bon moment.
      </p>
      <Link
        href="/login"
        className="mt-6 inline-block rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90"
      >
        Essayer la démonstration
      </Link>
      <Link href="/choix" className="ml-4 inline-block font-medium text-primary underline underline-offset-2">
        Nos choix de conception
      </Link>

      <h2 className="mt-12 text-2xl font-semibold">Les étapes</h2>
      <ol className="mt-6 grid gap-4 sm:grid-cols-2">
        {steps.map((step, i) => (
          <li key={step.title} className="rounded-lg border border-border p-5">
            <p className="text-sm font-medium text-primary">Étape {i + 1}</p>
            <h3 className="mt-1 text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
