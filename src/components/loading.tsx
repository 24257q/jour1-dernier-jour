/** Indicateur de chargement annoncé aux lecteurs d'écran (role="status"). */
export function Loading({ label }: { label: string }) {
  return (
    <div className="page">
      <div role="status" className="flex items-center gap-3 text-muted">
        <span aria-hidden="true" className="flex gap-1">
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand [animation-delay:150ms]" />
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand [animation-delay:300ms]" />
        </span>
        {label}
      </div>
    </div>
  );
}
