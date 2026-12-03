import type { Metadata } from "next";
import { Suspense } from "react";
import { Check, PartyPopper } from "lucide-react";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ONBOARDING_KEYS } from "@/lib/onboarding";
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
    const text = key === "equipment" && equipment.length === 0 ? o.steps.equipmentNone : o.steps[key];
    return {
      key,
      title: text.title,
      description: format(text.text, {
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
      <header className="on-dark surface-ink relative overflow-hidden rounded-[28px] px-6 py-9 sm:px-10">
        <h1 className="tracking-display text-[clamp(1.875rem,4.5vw,2.75rem)] font-bold">{format(o.welcome, { name: user.name.split(" ")[0] })}</h1>
        <p className="mt-3 max-w-xl text-white/80">{o.lede}</p>
        <div className="mt-7">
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

      {finished && (
        <p role="status" className="alert alert-ok mt-6 flex items-center gap-3">
          <PartyPopper aria-hidden="true" size={20} />
          {o.finished}
        </p>
      )}

      <ol className="mt-8 space-y-3">
        {steps.map((step, i) => {
          const done = user.onboardingSteps.includes(step.key);
          return (
            <li key={step.key} className={`card flex gap-4 p-5 transition-colors sm:p-6 ${done ? "bg-surface-2" : ""}`}>
              <span
                aria-hidden="true"
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-base font-bold ${
                  done ? "bg-brand text-white" : "border-2 border-ink bg-surface text-ink"
                }`}
              >
                {done ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className={`text-lg font-semibold ${done ? "text-muted line-through decoration-brand/50" : ""}`}>
                  <span className="sr-only">{format(o.step, { n: i + 1 })} </span>
                  {step.title}
                  {done && <span className="sr-only"> ({dict.track.done})</span>}
                </h2>
                <p className="mt-1 text-muted">{step.description}</p>
                <form action={toggleOnboardingStep} className="mt-4">
                  <input type="hidden" name="step" value={step.key} />
                  <input type="hidden" name="total" value={steps.length} />
                  <button type="submit" className={`btn btn-sm ${done ? "btn-secondary" : "btn-primary"}`}>
                    {done ? o.markTodo : o.markDone}
                    <span className="sr-only"> : {step.title}</span>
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
