import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">Page introuvable</h1>
      <p className="mt-3 text-muted">
        Cette page n&apos;existe pas, ou vous n&apos;avez pas les droits pour la consulter.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"
      >
        Retour au tableau de bord
      </Link>
    </div>
  );
}
