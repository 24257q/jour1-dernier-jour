/**
 * Logo : un trait qui va d'un point plein (le premier jour) à un anneau
 * (le dernier jour). Le SVG est décoratif ; le texte lit « Jour 1 au dernier jour ».
 */
export function Brand() {
  return (
    <span className="inline-flex items-center gap-2.5 font-bold tracking-tight">
      <svg aria-hidden="true" width="34" height="14" viewBox="0 0 34 14" fill="none">
        <circle cx="5" cy="7" r="4.5" fill="var(--signal)" />
        <path d="M9.5 7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="28" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>
        Jour 1<span className="sr-only"> au</span>
        <span aria-hidden="true" className="mx-1.5 font-normal opacity-70">/</span>
        Dernier jour
      </span>
    </span>
  );
}
