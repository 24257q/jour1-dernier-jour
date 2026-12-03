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
      <h1 className="text-3xl font-bold">Bienvenue {user.name} !</h1>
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
          className="mt-2 block h-3 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-primary"
        />
      </div>

      {finished && (
        <p role="status" className="mt-6 rounded-md border border-green-700 bg-green-50 px-4 py-3 text-green-800">
          Bravo, votre accueil est terminé ! Votre manager a été prévenu.
        </p>
      )}

      <ol className="mt-8 space-y-4">
        {steps.map((step, i) => {
          const done = user.onboardingSteps.includes(step.key);
          return (
            <li
              key={step.key}
              className={`rounded-lg border p-5 ${done ? "border-green-600 bg-green-50" : "border-border"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-xl">
                  <h2 className="text-lg font-semibold">
                    <span className="text-muted">Étape {i + 1} · </span>
                    {step.title}
                    {done && <span className="ml-2 text-base font-medium text-green-800">(terminée)</span>}
                  </h2>
                  <p className="mt-1 text-muted">{step.description}</p>
                </div>
                <form action={toggleOnboardingStep}>
                  <input type="hidden" name="step" value={step.key} />
                  <input type="hidden" name="total" value={steps.length} />
                  <button
                    type="submit"
                    className={`rounded-md px-4 py-2 text-sm font-medium hover:opacity-90 ${
                      done
                        ? "border border-border bg-white"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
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
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Suspense fallback={<Loading label="Chargement de votre parcours…" />}>
        <OnboardingContent />
      </Suspense>
    </div>
  );
}
