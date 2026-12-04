import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Languages,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { HeroLifeline } from "@/components/lifeline";
import { getI18n } from "@/i18n/server";
import { Ez } from "@/components/easy";
import type { Role } from "@/generated/prisma/enums";

const FEATURE_ICONS = [UserRoundCheck, BellRing, Sparkles, ShieldCheck, Languages];
const ROLES: Role[] = ["HR", "ADMIN", "IT", "MANAGER", "EMPLOYEE"];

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
      <div aria-hidden="true" className="rise relative rounded-2xl border border-line bg-surface-2 p-1.5 shadow-pop">
        <div className="rounded-xl border border-line bg-surface p-5 text-ink">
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
              <div key={label} className="rounded-lg border border-line bg-surface-2 px-3 py-2">
                <p className="text-muted">{label}</p>
                <p className="mt-0.5 font-semibold">{["05/01", "Marc M.", "💻 🎧"][i]}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="rise absolute -bottom-4 start-4 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[0.8125rem] shadow-pop sm:start-8" style={{ animationDelay: "400ms" }}>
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
    <>
      <section aria-labelledby="hero-title" className="surface-grid relative overflow-hidden border-b border-line">
        <div className="container-page relative grid items-center gap-12 pb-12 pt-12 sm:pb-16 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 id="hero-title" className="text-[clamp(1.875rem,4.4vw,3rem)] font-semibold leading-[1.08]">
              {h.title}
            </h1>
            <p className="mt-4 max-w-lg text-base text-muted">
              <Ez {...i18n.ez("home.lede")} />
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/login" className="btn btn-primary px-4">
                {h.ctaLogin}
                <ArrowRight aria-hidden="true" size={16} className="rtl:-scale-x-100" />
              </Link>
            </div>
          </div>
          <Preview />
        </div>

        <div className="container-page relative pb-12 pt-6 sm:pb-16">
          <h2 className="text-[0.8125rem] font-medium text-muted">{h.cycleTitle}</h2>
          <div className="mt-6">
            <HeroLifeline stages={h.stages} />
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title" className="container-page py-12 sm:py-16">
        <div className="max-w-2xl">
          <h2 id="features-title" className="text-[clamp(1.375rem,2.6vw,1.75rem)] font-semibold">
            {h.featuresTitle}
          </h2>
          <p className="lede">{h.featuresLede}</p>
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {h.features.map((f, i) => {
            const Icon = FEATURE_ICONS[i] ?? BadgeCheck;
            return (
              <li key={f.title} className={`card flex gap-3.5 p-4 sm:block sm:p-5 ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"} ${i === h.features.length - 1 && i % 2 === 0 ? "sm:col-span-2" : ""}`}>
                <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-surface-2 text-brand">
                  <Icon size={16} />
                </span>
                <span>
                  <h3 className="font-semibold sm:mt-4">{f.title}</h3>
                  <p className="mt-1 text-muted">{f.text}</p>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="roles-title" className="border-y border-line bg-surface">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 id="roles-title" className="text-[clamp(1.375rem,2.6vw,1.75rem)] font-semibold">
              {h.rolesTitle}
            </h2>
            <p className="lede">{h.rolesLede}</p>
          </div>
          <dl className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {ROLES.map((role, i) => (
              <div key={role} className={`rounded-xl border border-line bg-surface-2 p-4 ${i === 0 ? "sm:col-span-2" : ""}`}>
                <dt className="flex items-center gap-2 font-semibold">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />
                  {dict.roles[role].label}
                </dt>
                <dd className="mt-1 text-muted">{dict.roles[role].about}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="container-page py-12 sm:py-16">
        <div className="card flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 id="cta-title" className="text-xl font-semibold">
              {h.ctaTitle}
            </h2>
            <p className="mt-1 max-w-xl text-muted">{h.ctaText}</p>
          </div>
          <Link href="/login" className="btn btn-primary shrink-0 px-4">
            {h.ctaLogin}
            <ArrowRight aria-hidden="true" size={16} className="rtl:-scale-x-100" />
          </Link>
        </div>
      </section>
    </>
  );
}
