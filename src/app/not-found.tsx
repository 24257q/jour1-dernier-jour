import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-narrow">
      <h1 className="page-title">Page introuvable</h1>
      <p className="mt-3 text-muted">
        Cette page n&apos;existe pas, ou vous n&apos;avez pas les droits pour la consulter.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block btn btn-primary"
      >
        Retour au tableau de bord
      </Link>
    </div>
  );
}
