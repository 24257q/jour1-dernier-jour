"use client";

import { useActionState, useEffect, useRef } from "react";
import { scheduleDeparture, type DepartureFormState } from "@/app/actions/lifecycle";
import { RETENTION_LABELS } from "@/lib/lifecycle";

const inputClass =
  "mt-1 block w-full rounded-md border border-slate-500 px-3 py-2 aria-[invalid=true]:border-2 aria-[invalid=true]:border-red-700";

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="mt-1 text-sm font-medium text-red-700">
      {messages[0]}
    </p>
  );
}

export function DepartureForm({ employees, today }: { employees: { id: string; name: string }[]; today: string }) {
  const [state, action, pending] = useActionState<DepartureFormState, FormData>(scheduleDeparture, {});
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.errors || state.success) messageRef.current?.focus();
  }, [state]);
  const e = state.errors ?? {};

  return (
    <form action={action} noValidate className="space-y-5" key={state.success ?? "form"}>
      {(state.errors || state.success) && (
        <div
          ref={messageRef}
          tabIndex={-1}
          role={state.errors ? "alert" : "status"}
          className={`rounded-md border-2 px-4 py-3 ${
            state.errors ? "border-red-700 bg-red-50 text-red-800" : "border-green-700 bg-green-50 text-green-800"
          }`}
        >
          {state.errors ? state.message : state.success}
        </div>
      )}

      {employees.length === 0 ? (
        <p className="text-muted">Aucun collaborateur actif sans départ planifié.</p>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="userId" className="font-medium">
                Collaborateur <span aria-hidden="true">*</span>
              </label>
              <select
                id="userId"
                name="userId"
                required
                defaultValue=""
                aria-invalid={e.userId ? true : undefined}
                aria-describedby={e.userId ? "userId-error" : undefined}
                className={inputClass}
              >
                <option value="" disabled>
                  Choisir un collaborateur
                </option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
              <FieldError id="userId-error" messages={e.userId} />
            </div>

            <div>
              <label htmlFor="closeAt" className="font-medium">
                Date de fermeture du compte <span aria-hidden="true">*</span>
              </label>
              <input
                id="closeAt"
                name="closeAt"
                type="date"
                min={today}
                required
                aria-invalid={e.closeAt ? true : undefined}
                aria-describedby={e.closeAt ? "closeAt-error closeAt-hint" : "closeAt-hint"}
                className={inputClass}
              />
              <p id="closeAt-hint" className="mt-1 text-sm text-muted">
                Un rappel est envoyé à l&apos;IT et au manager 3 jours avant.
              </p>
              <FieldError id="closeAt-error" messages={e.closeAt} />
            </div>
          </div>

          <fieldset aria-describedby={e.retention ? "retention-error" : undefined}>
            <legend className="font-medium">
              Durée de conservation des données <span aria-hidden="true">*</span>
            </legend>
            <p className="text-sm text-muted">
              Après cette durée, les données personnelles sont supprimées définitivement (RGPD).
              La boîte mail reste surveillée jusque-là.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(Object.keys(RETENTION_LABELS) as (keyof typeof RETENTION_LABELS)[]).map((key) => (
                <div key={key} className="flex gap-3 rounded-md border border-border p-3">
                  <input
                    type="radio"
                    id={`retention-${key}`}
                    name="retention"
                    value={key}
                    defaultChecked={key === "STANDARD"}
                    aria-describedby={`retention-${key}-help`}
                    className="mt-1 h-5 w-5"
                  />
                  <div>
                    <label htmlFor={`retention-${key}`} className="font-medium">
                      {RETENTION_LABELS[key].label}
                    </label>
                    <p id={`retention-${key}-help`} className="text-sm text-muted">
                      {RETENTION_LABELS[key].help}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <FieldError id="retention-error" messages={e.retention} />
          </fieldset>

          <div>
            <label htmlFor="reason" className="font-medium">
              Motif <span className="font-normal text-muted">(facultatif)</span>
            </label>
            <input id="reason" name="reason" className={inputClass} />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Enregistrement…" : "Planifier le départ"}
          </button>
        </>
      )}
    </form>
  );
}
