/** Indicateur de chargement annoncé aux lecteurs d'écran (role="status"). */
export function Loading({ label }: { label: string }) {
  return (
    <div className="page">
      <p role="status" className="flex items-center gap-3 text-muted">
        <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-primary" />
        {label}
      </p>
    </div>
  );
}
