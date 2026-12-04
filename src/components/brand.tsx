/**
 * Logo : un flux qui part d'un point plein (le premier jour) et arrive à un
 * anneau (le dernier jour). Le SVG est décoratif ; le nom est lu en texte.
 */
export function Brand({ name, compact = false }: { name: string; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap font-semibold">
      <span
        aria-hidden="true"
        className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-on-brand"
      >
        <svg width="18" height="10" viewBox="0 0 22 12" fill="none" className="rtl:-scale-x-100">
          <circle cx="4" cy="6" r="3.5" fill="currentColor" />
          <path d="M8 6c2-3 4-3 6 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
          <circle cx="18" cy="6" r="3" stroke="currentColor" strokeWidth="2" />
        </svg>
      </span>
      {!compact && <span className="sr-only text-sm tracking-tight sm:not-sr-only">{name}</span>}
    </span>
  );
}
