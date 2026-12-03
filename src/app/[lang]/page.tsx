import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Compass,
  Languages,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { HeroLifeline } from "@/components/lifeline";
import { getI18n } from "@/i18n/server";
import type { Role } from "@/generated/prisma/enums";

const FEATURE_ICONS = [UserRoundCheck, BellRing, Sparkles, ShieldCheck, Languages, Compass];
const ROLES: Role[] = ["HR", "ADMIN", "IT", "MANAGER", "EMPLOYEE"];

/** Courants d'air décoratifs du héros (animés sauf si l'utilisateur réduit les animations). */
function Airflow() {
  return (
    <svg aria-hidden="true" className="airflow pointer-events-none absolute inset-0 h-full w-full opacity-40 rtl:-scale-x-100" viewBox="0 0 1200 600" preserveAspectRatio="none" fill="none">
      <path d="M-50 420 C 250 340, 450 520, 750 400 S 1150 300, 1300 360" stroke="var(--aqua)" strokeWidth="1.2" strokeOpacity="0.35" />
      <path d="M-50 470 C 300 400, 520 560, 820 450 S 1150 380, 1300 420" stroke="var(--aqua)" strokeWidth="1" strokeOpacity="0.25" />
      <path d="M-50 370 C 220 300, 480 450, 760 350 S 1100 250, 1300 300" stroke="var(--signal)" strokeWidth="1" strokeOpacity="0.25" />
    </svg>
  );
}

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
    <figure className="relative">
      <figcaption className="sr-only">{h.previewLabel}</figcaption>
      <div aria-hidden="true" className="rise relative rounded-[22px] border border-white/10 bg-white/[0.06] p-2 shadow-2xl backdrop-blur">
        <div className="rounded-2xl bg-surface p-5 text-ink sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="avatar">NN</span>
              <div className="leading-tight">
                <p className="font-semibold">{h.previewName}</p>
                <p className="text-sm text-muted">{h.previewJob}</p>
              </div>
            </div>
            <span className="badge badge-info">{dict.status.IN_REVIEW}</span>
          </div>
          <ol className="mt-6 grid grid-cols-4 gap-2">
            {steps.map((s, i) => (
              <li key={s.label} className="relative">
                {i < steps.length - 1 && (
                  <span className={`absolute start-6 end-0 top-[11px] h-[3px] rounded-full ${s.state === "done" ? "bg-brand" : "bg-line"}`} />
                )}
                <span
                  className={`relative block h-6 w-6 rounded-full ${
                    s.state === "done" ? "bg-brand" : s.state === "current" ? "border-[6px] border-signal bg-ink" : "border-2 border-line-strong bg-surface"
                  }`}
                />
                <span className={`mt-2 block text-xs ${s.state === "todo" ? "text-muted" : "font-semibold"}`}>{s.label}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 grid grid-cols-3 gap-2 text-xs">
            {[dict.detail.start, dict.detail.manager, dict.detail.equipment].map((label, i) => (
              <div key={label} className="rounded-xl bg-mist px-3 py-2.5">
                <p className="text-muted">{label}</p>
                <p className="mt-0.5 font-semibold">{["05/01", "Marc M.", "💻 🎧"][i]}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="rise absolute -bottom-5 start-4 flex items-center gap-2.5 rounded-full bg-ink/90 px-4 py-2.5 text-sm text-white shadow-xl ring-1 ring-white/15 sm:start-10" style={{ animationDelay: "400ms" }}>
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-aqua" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-aqua" />
        </span>
        <span className="font-semibold text-aqua">{h.previewLive}</span>
        <span className="text-white/80">{h.previewToast}</span>
      </div>
    </figure>
  );
}

export default async function Home() {
  const { dict } = await getI18n();
  const h = dict.home;
  return (
    <>
      <section aria-labelledby="hero-title" className="on-dark surface-ink relative overflow-hidden">
        <Airflow />
        <div className="container-page relative grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-medium text-white/85">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal" />
              {h.badge}
            </p>
            <h1 id="hero-title" className="tracking-display mt-6 text-[clamp(2.5rem,6.2vw,4.5rem)] font-bold leading-[1.02]">
              {h.title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{h.lede}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/login" className="btn btn-signal h-12 px-6 text-base">
                {h.ctaLogin}
                <ArrowRight aria-hidden="true" size={18} className="rtl:-scale-x-100" />
              </Link>
              <Link href="/choix" className="btn h-12 border-white/25 px-6 text-base text-white hover:border-white/60 hover:bg-white/5">
                {h.ctaChoices}
              </Link>
            </div>
          </div>
          <Preview />
        </div>

        <div className="container-page relative border-t border-white/10 pb-20 pt-14">
          <h2 className="text-sm font-semibold text-aqua">{h.cycleTitle}</h2>
          <div className="mt-8">
            <HeroLifeline stages={h.stages} />
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title" className="container-page py-20">
        <div className="max-w-2xl">
          <h2 id="features-title" className="tracking-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-bold">
            {h.featuresTitle}
          </h2>
          <p className="lede">{h.featuresLede}</p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {h.features.map((f, i) => {
            const Icon = FEATURE_ICONS[i] ?? BadgeCheck;
            return (
              <li key={f.title} className="card card-pad group transition-transform duration-200 hover:-translate-y-0.5">
                <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon size={21} />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-muted">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="roles-title" className="border-y border-line bg-surface">
        <div className="container-page grid gap-10 py-20 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 id="roles-title" className="tracking-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-bold">
              {h.rolesTitle}
            </h2>
            <p className="lede">{h.rolesLede}</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((role, i) => (
              <div key={role} className={`rounded-2xl border border-line bg-mist p-5 ${i === 0 ? "sm:col-span-2" : ""}`}>
                <dt className="flex items-center gap-2.5 font-semibold">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />
                  {dict.roles[role].label}
                </dt>
                <dd className="mt-1.5 text-muted">{dict.roles[role].about}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="container-page py-20">
        <div className="on-dark surface-ink relative overflow-hidden rounded-[28px] px-6 py-14 text-center sm:px-12">
          <h2 id="cta-title" className="tracking-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-bold">
            {h.ctaTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">{h.ctaText}</p>
          <Link href="/login" className="btn btn-signal mt-8 h-12 px-6 text-base">
            {h.ctaLogin}
            <ArrowRight aria-hidden="true" size={18} className="rtl:-scale-x-100" />
          </Link>
        </div>
      </section>
    </>
  );
}
