/**
 * Nom de l'application. La flèche est dessinée en SVG (indépendante de la
 * police) et masquée aux lecteurs d'écran, qui lisent « Jour 1 au dernier jour ».
 */
export function Brand() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>Jour 1</span>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 8h12M9 3l5 5-5 5" />
      </svg>
      <span className="sr-only">au</span>
      <span>Dernier jour</span>
    </span>
  );
}
