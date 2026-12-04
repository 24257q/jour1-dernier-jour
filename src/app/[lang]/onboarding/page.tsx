import type { Metadata } from "next";
import { Suspense } from "react";
import { Check, Handshake, KeyRound, Laptop, PartyPopper, ScrollText, Smartphone, type LucideIcon } from "lucide-react";
import { Ez } from "@/components/easy";
import { EasyToggle } from "@/components/display-prefs";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ONBOARDING_KEYS, type OnboardingKey } from "@/lib/onboarding";

/** Pictogrammes affichés en lecture facile : une image pour chaque étape. */
const PICTO: Record<OnboardingKey, LucideIcon> = {
  login: KeyRound,
  mfa: Smartphone,
  equipment: Laptop,
  charter: ScrollText,
  manager: Handshake,
};
import { toggleOnboardingStep } from "@/app/actions/lifecycle";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.onboarding };
}

async function OnboardingContent() {
  const [session, i18n] = await Promise.all([requireUser(["EMPLOYEE"]), getI18n()]);
  const { dict, format } = i18n;
  const o = dict.onboarding;
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    select: {
      name: true,
      email: true,
      onboardingSteps: true,
      onboardingCompletedAt: true,
      manager: { select: { name: true } },
      originRequest: { select: { equipment: true } },
    },
  });

  const equipment = user.originRequest?.equipment ?? [];
  const steps = ONBOARDING_KEYS.map((key) => {
    const k = key === "equipment" && equipment.length === 0 ? "equipmentNone" : key;
    const title = i18n.ez(`onboarding.steps.${k}.title`);
    return {
      key,
      title,
      description: i18n.ez(`onboarding.steps.${k}.text`, {
        email: user.email,
        equipment,
        manager: user.manager?.name ?? dict.roles.MANAGER.label,
      }),
    };
  });
  const doneCount = steps.filter((s) => user.onboardingSteps.includes(s.key)).length;
  const finished = doneCount === steps.length;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <>
      <header className="on-dark surface-ink relative overflow-hidden rounded-2xl px-5 py-6 sm:rounded-[28px] sm:px-10 sm:py-9">
        <h1 className="tracking-display text-[clamp(1.5rem,4.5vw,2.75rem)] font-bold">{format(o.welcome, { name: user.name.split(" ")[0] })}</h1>
        <p className="mt-2 max-w-xl text-[0.9375rem] text-white/80 sm:mt-3 sm:text-base"><Ez {...i18n.ez("onboarding.lede")} />
        </p>
        <div className="mt-5 sm:mt-7">
          <label htmlFor="onboarding-progress" className="flex items-baseline justify-between text-sm font-medium text-white/85">
            {format(o.progress, { n: doneCount, total: steps.length })}
            <span aria-hidden="true" className="text-2xl font-bold tabular-nums text-aqua">
              {percent}%
            </span>
          </label>
          <progress
            id="onboarding-progress"
            value={doneCount}
            max={steps.length}
            className="mt-2 block h-2.5 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-aqua [&::-webkit-progress-bar]:bg-white/15 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-aqua"
          />
        </div>
      </header>

      <div className="mt-4">
        <EasyToggle label={dict.nav.easy} hint={dict.nav.easyHint} />
      </div>

      {finished && (
        <p role="status" className="alert alert-ok mt-6 flex items-center gap-3">
          <PartyPopper aria-hidden="true" size={20} />
          <span>
            <Ez {...i18n.ez("onboarding.finished")} />
          </span>
        </p>
      )}

      <ol className="mt-4 space-y-2.5 sm:mt-8 sm:space-y-3">
        {steps.map((step, i) => {
          const done = user.onboardingSteps.includes(step.key);
          return (
            <li key={step.key} className={`card flex gap-3 p-4 transition-colors sm:gap-4 sm:p-6 ${done ? "bg-surface-2" : ""}`}>
              <span
                aria-hidden="true"
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold sm:h-10 sm:w-10 sm:text-base ${
                  done ? "bg-brand text-on-brand" : "border-2 border-ink bg-surface text-ink"
                }`}
              >
                {done ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              {(() => {
                const Picto = PICTO[step.key];
                return (
                  <span aria-hidden="true" className="easy-only grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand sm:h-14 sm:w-14 sm:rounded-2xl">
                    <Picto className="h-5 w-5 sm:h-7 sm:w-7" />
                  </span>
                );
              })()}
              <div className="min-w-0 flex-1">
                <h2 className={`text-base font-semibold sm:text-lg ${done ? "text-muted line-through decoration-brand/50" : ""}`}>
                  <span className="sr-only">{format(o.step, { n: i + 1 })} </span>
                  <Ez {...step.title} />
                  {done && <span className="sr-only"> ({dict.track.done})</span>}
                </h2>
                <p className="mt-0.5 text-sm text-muted sm:mt-1 sm:text-base">
                  <Ez {...step.description} />
                </p>
                <form action={toggleOnboardingStep} className="mt-3 sm:mt-4">
                  <input type="hidden" name="step" value={step.key} />
                  <input type="hidden" name="total" value={steps.length} />
                  <button type="submit" className={`btn btn-sm ${done ? "btn-secondary" : "btn-primary"}`}>
                    {done ? o.markTodo : o.markDone}
                    <span className="sr-only">
                      {" : "}
                      <Ez {...step.title} />
                    </span>
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default async function OnboardingPage() {
  const { dict } = await getI18n();
  return (
    <div className="page-narrow">
      <Suspense fallback={<Loading label={dict.common.loading} />}>
        <OnboardingContent />
      </Suspense>
    </div>
  );
}
