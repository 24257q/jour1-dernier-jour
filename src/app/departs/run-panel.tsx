"use client";

import { useActionState } from "react";
import { runLifecycleNow, type RunState } from "@/app/actions/lifecycle";

const STEP_LABELS: Record<string, string> = {
  CLOSE_REMINDER: "rappel avant fermeture envoyé",
  CLOSE: "compte fermé",
  DELETE_REMINDER: "rappel avant suppression envoyé",
  DELETE: "données supprimées",
};

/** Lance à la demande le traitement quotidien (normalement fait par Vercel Cron). */
export function RunPanel() {
  const [state, action, pending] = useActionState<RunState, FormData>(runLifecycleNow, {});

  return (
    <form action={action} className="space-y-3">
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border-2 border-primary px-4 py-2 font-medium text-primary hover:bg-blue-50 disabled:opacity-60"
      >
        {pending ? "Traitement…" : "Exécuter les échéances maintenant"}
      </button>
      <div role="status" aria-live="polite">
        {state.report &&
          (state.report.length === 0 ? (
            <p className="text-muted">Aucune échéance à traiter aujourd&apos;hui.</p>
          ) : (
            <ul className="list-disc pl-5">
              {state.report.map((r, i) => (
                <li key={i}>
                  {r.name} : {STEP_LABELS[r.step] ?? r.step}
                </li>
              ))}
            </ul>
          ))}
      </div>
    </form>
  );
}
