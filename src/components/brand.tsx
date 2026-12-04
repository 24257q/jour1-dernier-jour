/**
 * Logo : un flux qui part d'un point plein (le premier jour) et arrive à un
 * anneau (le dernier jour). Le SVG est décoratif ; le nom est lu en texte.
 */
export function Brand({ name, compact = false }: { name: string; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap font-semibold">
      <span
        aria-hidden="true"
        className="grid h-9 w-9 place-items-center rounded-xl bg-night text-white shadow-[0_6px_16px_-8px_rgb(11_31_38/0.8)]"
      >
        <svg width="22" height="12" viewBox="0 0 22 12" fill="none" className="rtl:-scale-x-100">
          <circle cx="4" cy="6" r="3.5" fill="var(--signal)" />
          <path d="M8 6c2-3 4-3 6 0" stroke="var(--aqua)" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="18" cy="6" r="3" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </span>
      {!compact && <span className="sr-only text-[1.0625rem] sm:not-sr-only">{name}</span>}
    </span>
  );
}
