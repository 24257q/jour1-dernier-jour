/**
 * « Ligne de vie » : l'élément visuel signature de l'application.
 * Un trait continu relie les étapes d'un compte, comme un flux d'air dans
 * un conduit. Toujours une vraie liste ordonnée (<ol>) : les lecteurs
 * d'écran lisent les étapes et leur état en toutes lettres. Les propriétés
 * logiques (start / end) font fonctionner la ligne de droite à gauche.
 */

export type TrackState = "done" | "current" | "blocked" | "todo";

function Check({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
    </svg>
  );
}

function Marker({ state }: { state: TrackState }) {
  if (state === "done")
    return (
      <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-on-brand">
        <Check size={11} />
      </span>
    );
  if (state === "current")
    return (
      <span className="relative grid h-5 w-5 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand/30" />
        <span className="relative block h-5 w-5 rounded-full border-[5px] border-brand bg-surface" />
      </span>
    );
  if (state === "blocked")
    return (
      <span className="grid h-5 w-5 place-items-center rounded-full bg-danger text-surface">
        <svg aria-hidden="true" width="8" height="8" viewBox="0 0 10 10" fill="currentColor">
          <rect x="2" y="1.5" width="2" height="7" rx="0.5" />
          <rect x="6" y="1.5" width="2" height="7" rx="0.5" />
        </svg>
      </span>
    );
  return <span className="block h-5 w-5 rounded-full border-[1.5px] border-line-strong bg-surface" />;
}

/** Version compacte : avancement d'une demande ou d'un parcours. */
export function Track({
  label,
  steps,
  stateText,
}: {
  label: string;
  steps: { key: string; label: string; state: TrackState; detail?: string }[];
  stateText: Record<TrackState, string>;
}) {
  return (
    <ol aria-label={label} className="flex flex-col sm:flex-row">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li
            key={step.key}
            aria-current={step.state === "current" || step.state === "blocked" ? "step" : undefined}
            className="relative flex flex-1 gap-2.5 pb-3 sm:flex-col sm:gap-2 sm:pb-0 sm:pe-3"
          >
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute start-[9px] top-6 bottom-0.5 w-[2px] rounded-full sm:start-7 sm:end-1 sm:top-[9px] sm:bottom-auto sm:h-[2px] sm:w-auto ${
                  step.state === "done" ? "bg-brand" : "bg-line"
                }`}
              />
            )}
            <span className="relative z-10 flex shrink-0">
              <Marker state={step.state} />
            </span>
            <span className="leading-snug">
              <span className={`block ${step.state === "todo" ? "text-muted" : "font-semibold"}`}>{step.label}</span>
              {step.detail && <span className="block text-sm text-muted">{step.detail}</span>}
              <span className="sr-only"> ({stateText[step.state]})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
