import Link from "next/link";
import { ArrowRight, DoorOpen, Eraser, FilePlus2, KeyRound, ShieldCheck, Sparkles } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { EzOnly } from "@/components/easy";

/** Une pastille d'icône par étape du cycle de vie. */
const STAGE_TILES = [
  { Icon: FilePlus2, tone: "" },
  { Icon: ShieldCheck, tone: "tile-violet" },
  { Icon: KeyRound, tone: "tile-ok" },
  { Icon: Sparkles, tone: "tile-warn" },
  { Icon: DoorOpen, tone: "tile-sand" },
  { Icon: Eraser, tone: "tile-danger" },
];

/** Aperçu du produit : une vraie demande suivie en direct (maquette décorative, décrite en texte). */
async function Preview() {
  const { dict } = await getI18n();
  const h = dict.home;
  const steps = [
    { label: dict.status.SUBMITTED, state: "done" },
    { label: dict.status.IN_REVIEW, state: "done" },
    { label: dict.status.APPROVED, state: "current" },
    { label: dict.detail.stepActivated, state: "todo" },
  ] as const;
  return (
    <figure className="relative hidden sm:block">
      <figcaption className="sr-only">{h.previewLabel}</figcaption>
      <div aria-hidden="true" className="rise relative rounded-[24px] border border-line bg-surface-2 p-2 shadow-pop">
        <div className="rounded-[18px] border border-line bg-surface p-6 text-ink">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="avatar">NN</span>
              <div className="leading-tight">
                <p className="font-semibold">{h.previewName}</p>
                <p className="text-[0.8125rem] text-muted">{h.previewJob}</p>
              </div>
            </div>
            <span className="badge badge-info">{dict.status.IN_REVIEW}</span>
          </div>
          <ol className="mt-5 grid grid-cols-4 gap-2">
            {steps.map((s, i) => (
              <li key={s.label} className="relative">
                {i < steps.length - 1 && (
                  <span className={`absolute start-6 end-1 top-[9px] h-[2px] rounded-full ${s.state === "done" ? "bg-brand" : "bg-line"}`} />
                )}
                <span
                  className={`relative block h-5 w-5 rounded-full ${
                    s.state === "done" ? "bg-brand" : s.state === "current" ? "border-[5px] border-brand bg-surface" : "border-[1.5px] border-line-strong bg-surface"
                  }`}
                />
                <span className={`mt-2 block text-xs ${s.state === "todo" ? "text-muted" : "font-semibold"}`}>{s.label}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
            {[dict.detail.start, dict.detail.manager, dict.detail.equipment].map((label, i) => (
              <div key={label} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                <p className="text-muted">{label}</p>
                <p className="mt-0.5 font-semibold">{["05/01", "Marc M.", "💻 🎧"][i]}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="rise absolute -bottom-4 start-4 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[0.8125rem] shadow-pop sm:start-8" style={{ animationDelay: "400ms" }}>
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-ok" />
          <span className="relative h-2 w-2 rounded-full bg-ok" />
        </span>
        <span className="font-medium text-ok">{h.previewLive}</span>
        <span className="text-muted">{h.previewToast}</span>
      </div>
    </figure>
  );
}

export default async function Home() {
  const i18n = await getI18n();
  const { dict } = i18n;
  const h = dict.home;
  return (
    <div className="surface-grid">
      <section aria-labelledby="hero-title" className="container-page grid items-center gap-12 pb-10 pt-12 sm:pb-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="badge mb-5 inline-flex">{h.context}</p>
          <h1 id="hero-title" className="text-[clamp(2rem,4.6vw,3.25rem)] font-semibold leading-[1.06]">
            {h.title}
          </h1>
          <EzOnly className="mt-4 max-w-lg text-base text-muted" easy={i18n.ez("home.lede").easy} />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login" className="btn btn-primary px-5">
              {h.ctaLogin}
              <ArrowRight aria-hidden="true" size={16} className="rtl:-scale-x-100" />
            </Link>
          </div>
        </div>
        <Preview />
      </section>

      <section aria-labelledby="cycle-title" className="container-page pb-16 sm:pb-24">
        <h2 id="cycle-title" className="sr-only">
          {h.cycleTitle}
        </h2>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
          {h.stages.map((stage, i) => {
            const { Icon, tone } = STAGE_TILES[i];
            return (
              <li key={stage.label} className="card rise flex flex-col gap-4 p-4 sm:p-5" style={{ animationDelay: `${120 + i * 70}ms` }}>
                <span className="flex items-center justify-between">
                  <span aria-hidden="true" className={`tile ${tone}`}>
                    <Icon size={18} />
                  </span>
                  <span aria-hidden="true" className="font-mono text-xs font-semibold text-muted">
                    0{i + 1}
                  </span>
                </span>
                <span>
                  <span className="block font-semibold">{stage.label}</span>
                  <span className="mt-0.5 block text-[0.8125rem] text-muted">{stage.who}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
