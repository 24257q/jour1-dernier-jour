import Link from "next/link";
import { HeroLifeline } from "@/components/lifeline";

const stages = [
  {
    key: "demande",
    label: "Demande",
    who: "Ressources humaines",
    text: "Les RH décrivent l'arrivée : poste, date, manager, matériel.",
  },
  {
    key: "validation",
    label: "Validation",
    who: "Administrateur, informatique",
    text: "Acceptée, refusée ou mise en pause, toujours avec un motif écrit.",
  },
  {
    key: "activation",
    label: "Activation",
    who: "Nouveau collaborateur",
    text: "Un lien personnel pour choisir son mot de passe, et un récapitulatif clair.",
  },
  {
    key: "accueil",
    label: "Accueil",
    who: "Collaborateur, manager",
    text: "Cinq étapes guidées pour être opérationnel dès la première semaine.",
  },
  {
    key: "depart",
    label: "Départ",
    who: "Ressources humaines",
    text: "Une date de fermeture, une durée de conservation, des rappels avant chaque échéance.",
  },
  {
    key: "suppression",
    label: "Suppression",
    who: "Automatique",
    text: "Les données personnelles sont effacées. Seule une trace anonyme reste.",
  },
];

const roles = [
  ["Ressources humaines", "Demandent les comptes, planifient les départs."],
  ["Administrateur", "Valide, refuse ou met en pause. Gère les comptes et les liens d'activation."],
  ["Informatique", "Prépare le matériel, peut suspendre une demande en attente de budget."],
  ["Manager", "Reçoit le récapitulatif d'arrivée de son équipe et les rappels de départ."],
  ["Collaborateur", "Active son compte, suit son accueil, voit la date de son départ."],
];

export default function Home() {
  return (
    <>
      <section aria-labelledby="hero-title" className="on-ink bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pt-20">
          <h1
            id="hero-title"
            className="max-w-4xl text-[clamp(2.75rem,8vw,5.5rem)] font-bold leading-[0.95] tracking-[-0.045em]"
          >
            Du premier jour au dernier, sans étape oubliée.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">
            Chaque compte suit un seul parcours, de la demande d&apos;accès à
            l&apos;effacement des données. Chacun voit où il en est, et ce qu&apos;il
            lui reste à faire.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="btn bg-signal text-ink hover:bg-[#f7cf6c]"
            >
              Se connecter
            </Link>
            <Link href="/choix" className="font-medium text-white underline decoration-white/50 underline-offset-4 hover:decoration-white">
              Nos choix de conception
            </Link>
          </div>

          <h2 className="mt-20 text-sm font-semibold text-white/70">Le cycle de vie d&apos;un compte</h2>
          <div className="mt-6">
            <HeroLifeline stages={stages} />
          </div>
        </div>
      </section>

      <section aria-labelledby="roles-title" className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="roles-title" className="text-3xl font-bold tracking-tight">
              Un espace par personne
            </h2>
            <p className="mt-3 text-muted">
              Chacun se connecte avec son propre compte et ne voit que ce qui le concerne. Le
              serveur vérifie le rôle à chaque page et à chaque action.
            </p>
          </div>
          <dl className="divide-y divide-border border-y border-border">
            {roles.map(([role, text]) => (
              <div key={role} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-semibold">{role}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
