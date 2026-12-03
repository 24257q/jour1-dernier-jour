"use client";

import { useActionState } from "react";
import { Play } from "lucide-react";
import { runLifecycleNow, type RunState } from "@/app/actions/lifecycle";
import { useI18n } from "@/i18n/client";

/** Lance à la demande le traitement quotidien (normalement fait par Vercel Cron). */
export function RunPanel() {
  const { dict, format } = useI18n();
  const t = dict.departures;
  const [state, action, pending] = useActionState<RunState, FormData>(runLifecycleNow, {});

  return (
    <form action={action} className="space-y-3">
      <button type="submit" disabled={pending} className="btn btn-secondary whitespace-normal">
        <Play aria-hidden="true" size={16} className="rtl:-scale-x-100" />
        {pending ? t.running : t.run}
      </button>
      <div role="status" aria-live="polite">
        {state.report &&
          (state.report.length === 0 ? (
            <p className="text-muted">{t.nothing}</p>
          ) : (
            <ul className="list-disc space-y-1 ps-5">
              {state.report.map((r, i) => (
                <li key={i}>
                  {format((t.steps as Record<string, string>)[r.step] ?? `{name} : ${r.step}`, { name: r.name })}
                </li>
              ))}
            </ul>
          ))}
      </div>
    </form>
  );
}
