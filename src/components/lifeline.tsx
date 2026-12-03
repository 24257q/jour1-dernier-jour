/**
 * « Ligne de vie » : l'élément visuel signature de l'application.
 * Un trait continu relie les étapes d'un compte, comme un flux d'air dans
 * un conduit. Toujours une vraie liste ordonnée (<ol>) : les lecteurs
 * d'écran lisent les étapes et leur état en toutes lettres.
 */

export type TrackState = "done" | "current" | "blocked" | "todo";

const STATE_TEXT: Record<TrackState, string> = {
  done: "terminée",
  current: "étape actuelle",
  blocked: "bloquée",
  todo: "à venir",
};

function Marker({ state }: { state: TrackState }) {
  if (state === "done")
    return (
      <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-white">
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
        </svg>
      </span>
    );
  if (state === "current")
    return <span className="block h-6 w-6 rounded-full border-[6px] border-signal bg-ink ring-2 ring-ink" />;
  if (state === "blocked")
    return (
      <span className="grid h-6 w-6 place-items-center rounded-full bg-danger text-white">
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
          <rect x="2" y="1.5" width="2" height="7" rx="0.5" />
          <rect x="6" y="1.5" width="2" height="7" rx="0.5" />
        </svg>
      </span>
    );
  return <span className="block h-6 w-6 rounded-full border-2 border-[#6f8287] bg-surface" />;
}

/** Version compacte : avancement d'une demande ou d'un parcours. */
export function Track({
  label,
  steps,
}: {
  label: string;
  steps: { key: string; label: string; state: TrackState; detail?: string }[];
}) {
  return (
    <ol aria-label={label} className="flex flex-col gap-0 sm:flex-row">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const lineDone = step.state === "done";
        return (
          <li
            key={step.key}
            aria-current={step.state === "current" || step.state === "blocked" ? "step" : undefined}
            className="relative flex flex-1 gap-3 pb-5 sm:flex-col sm:gap-2 sm:pb-0 sm:pr-3"
          >
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute left-[11px] top-7 bottom-1 w-[3px] rounded sm:left-8 sm:right-1 sm:top-[10.5px] sm:bottom-auto sm:h-[3px] sm:w-auto ${
                  lineDone ? "bg-primary" : "bg-border"
                }`}
              />
            )}
            <span className="relative z-10 flex shrink-0">
              <Marker state={step.state} />
            </span>
            <span className="leading-snug">
              <span className={`block ${step.state === "todo" ? "text-muted" : "font-semibold"}`}>{step.label}</span>
              {step.detail && <span className="block text-sm text-muted">{step.detail}</span>}
              <span className="sr-only"> ({STATE_TEXT[step.state]})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Version « héros » de la page d'accueil : le cycle complet se dessine une fois. */
export function HeroLifeline({
  stages,
}: {
  stages: { key: string; label: string; who: string; text: string }[];
}) {
  return (
    <div className="relative">
      {/* Le trait (décoratif), dessiné de gauche à droite sur grand écran. */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute left-[14px] top-[13px] hidden h-2 lg:block"
        preserveAspectRatio="none"
        viewBox="0 0 1000 8"
        style={{ width: "calc(100% - (100% - 7.5rem) / 6)" }}
      >
        <path
          d="M0 4H1000"
          stroke="var(--signal)"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          className="lifeline-draw"
          style={{ ["--len" as string]: "1" }}
        />
      </svg>
      <ol className="relative grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-6">
        {stages.map((s, i) => {
          const first = i === 0;
          const last = i === stages.length - 1;
          return (
            <li key={s.key} className="relative pl-11 lg:pl-0 lg:pt-11">
              <span
                aria-hidden="true"
                className="lifeline-stop absolute left-0 top-0 grid h-7 w-7 place-items-center"
                style={{ animationDelay: `${200 + i * 220}ms` }}
              >
                {first ? (
                  <span className="h-7 w-7 rounded-full bg-signal" />
                ) : last ? (
                  <span className="h-7 w-7 rounded-full border-[3px] border-signal bg-ink" />
                ) : (
                  <span className="h-4 w-4 rounded-full border-[3px] border-signal bg-ink" />
                )}
              </span>
              <h3 className="text-lg font-semibold text-white">{s.label}</h3>
              <p className="mt-0.5 text-sm text-signal">{s.who}</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/80">{s.text}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
