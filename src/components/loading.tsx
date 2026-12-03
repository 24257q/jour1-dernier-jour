/** Indicateur de chargement annoncé aux lecteurs d'écran (role="status"). */
export function Loading({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <p role="status" className="text-muted">
        {label}
      </p>
    </div>
  );
}
