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
      <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-on-brand shadow-[0_4px_10px_-4px_rgb(15_118_110/0.8)]">
        <Check />
      </span>
    );
  if (state === "current")
    return (
      <span className="relative grid h-7 w-7 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-signal/50" />
        <span className="relative block h-7 w-7 rounded-full border-[7px] border-signal bg-night" />
      </span>
    );
  if (state === "blocked")
    return (
      <span className="grid h-7 w-7 place-items-center rounded-full bg-danger text-surface">
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
          <rect x="2" y="1.5" width="2" height="7" rx="0.5" />
          <rect x="6" y="1.5" width="2" height="7" rx="0.5" />
        </svg>
      </span>
    );
  return <span className="block h-7 w-7 rounded-full border-2 border-line-strong bg-surface" />;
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
            className="relative flex flex-1 gap-3 pb-4 sm:flex-col sm:gap-2.5 sm:pb-0 sm:pe-3"
          >
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute start-[12.5px] top-8 bottom-1 w-[3px] rounded-full sm:start-9 sm:end-1 sm:top-[12.5px] sm:bottom-auto sm:h-[3px] sm:w-auto ${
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

/** Version « héros » de la page d'accueil : le cycle complet se dessine une fois. */
export function HeroLifeline({ stages }: { stages: { label: string; who: string; text: string }[] }) {
  return (
    <div className="relative">
      {/* Le trait (décoratif), dessiné une fois sur grand écran, du premier au dernier repère. */}
      <span
        aria-hidden="true"
        className="lifeline-draw pointer-events-none absolute start-[14px] top-[13px] hidden h-[3px] rounded-full bg-gradient-to-r from-signal via-aqua to-aqua lg:block rtl:bg-gradient-to-l"
        style={{ width: "calc(100% - (100% - 7.5rem) / 6)" }}
      />
      <ol className="relative grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-6">
        {stages.map((s, i) => {
          const first = i === 0;
          const last = i === stages.length - 1;
          return (
            <li key={s.label} className="relative ps-11 lg:ps-0 lg:pt-12">
              <span
                aria-hidden="true"
                className="lifeline-stop absolute start-0 top-0 grid h-7 w-7 place-items-center"
                style={{ animationDelay: `${200 + i * 220}ms` }}
              >
                {first ? (
                  <span className="h-7 w-7 rounded-full bg-signal shadow-[0_0_24px_rgb(245_192_66/0.6)]" />
                ) : last ? (
                  <span className="h-7 w-7 rounded-full border-[3px] border-aqua bg-night" />
                ) : (
                  <span className="h-4 w-4 rounded-full border-[3px] border-aqua bg-night" />
                )}
              </span>
              <h3 className="text-lg font-semibold text-white">{s.label}</h3>
              <p className="mt-0.5 text-sm font-medium text-aqua">{s.who}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75 sm:mt-2 sm:text-[0.9375rem]">{s.text}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
