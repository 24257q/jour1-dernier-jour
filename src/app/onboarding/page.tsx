import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { onboardingSteps } from "@/lib/onboarding";
import { toggleOnboardingStep } from "@/app/actions/lifecycle";

export const metadata: Metadata = { title: "Mon accueil – Jour 1 – Dernier jour" };

async function OnboardingContent() {
  const session = await requireUser(["EMPLOYEE"]);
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

  const steps = onboardingSteps({
    email: user.email,
    managerName: user.manager?.name,
    equipment: user.originRequest?.equipment ?? [],
  });
  const doneCount = steps.filter((s) => user.onboardingSteps.includes(s.key)).length;
  const finished = doneCount === steps.length;

  return (
    <>
      <h1 className="page-title">Bienvenue {user.name} !</h1>
      <p className="mt-2 text-muted">
        Votre compte est actif. Suivez ces étapes à votre rythme : votre progression est
        enregistrée et votre manager est prévenu quand tout est terminé.
      </p>

      <div className="mt-8">
        <label htmlFor="onboarding-progress" className="font-medium">
          Progression : {doneCount} étape{doneCount > 1 ? "s" : ""} sur {steps.length}
        </label>
        <progress
          id="onboarding-progress"
          value={doneCount}
          max={steps.length}
          className="mt-2 block h-3 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-border-soft [&::-webkit-progress-value]:bg-primary"
        />
      </div>

      {finished && (
        <p role="status" className="mt-6 alert alert-ok">
          Bravo, votre accueil est terminé ! Votre manager a été prévenu.
        </p>
      )}

      <ol className="mt-10">
        {steps.map((step, i) => {
          const done = user.onboardingSteps.includes(step.key);
          const last = i === steps.length - 1;
          return (
            <li key={step.key} className="relative grid grid-cols-[2.5rem_1fr] gap-x-4 pb-8">
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[19px] top-11 bottom-1 w-[3px] rounded ${done ? "bg-primary" : "bg-border"}`}
                />
              )}
              <span
                aria-hidden="true"
                className={`grid h-10 w-10 place-items-center rounded-full text-lg font-bold ${
                  done ? "bg-primary text-white" : "border-2 border-ink bg-surface text-ink"
                }`}
              >
                {done ? (
                  <svg width="16" height="16" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <div className="pt-1.5">
                <div className="max-w-md">
                  <h2 className="text-lg font-semibold">
                    <span className="sr-only">Étape {i + 1} : </span>
                    {step.title}
                    {done && <span className="sr-only"> (terminée)</span>}
                  </h2>
                  <p className="mt-1 text-muted">{step.description}</p>
                </div>
                <form action={toggleOnboardingStep} className="mt-3">
                  <input type="hidden" name="step" value={step.key} />
                  <input type="hidden" name="total" value={steps.length} />
                  <button type="submit" className={`btn btn-sm ${done ? "btn-secondary" : "btn-primary"}`}>
                    {done ? "Marquer comme à faire" : "Marquer comme terminée"}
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

export default function OnboardingPage() {
  return (
    <div className="page-narrow">
      <Suspense fallback={<Loading label="Chargement de votre parcours…" />}>
        <OnboardingContent />
      </Suspense>
    </div>
  );
}
