"use client";

import { useActionState } from "react";
import { updateTimeZone } from "@/app/actions/auth";

/** Choix du fuseau horaire ; les libellés sont déjà traduits côté serveur. */
export function TimeZoneForm({
  options,
  current,
  labels,
}: {
  options: { value: string; label: string }[];
  current: string;
  labels: { field: string; save: string; saved: string };
}) {
  const [state, action, pending] = useActionState(updateTimeZone, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="timeZone">{labels.field}</label>
        <select id="timeZone" name="timeZone" defaultValue={current}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn btn-secondary">
        {labels.save}
      </button>
      <p role="status" className="text-sm font-medium text-brand">
        {state.saved && !pending ? labels.saved : ""}
      </p>
    </form>
  );
}
