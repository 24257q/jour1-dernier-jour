"use client";

import { useActionState, useEffect, useRef } from "react";
import { scheduleDeparture, type DepartureFormState } from "@/app/actions/lifecycle";
import { useI18n } from "@/i18n/client";

const RETENTIONS = ["STANDARD", "LONG"] as const;

export function DepartureForm({ employees, today }: { employees: { id: string; name: string }[]; today: string }) {
  const i18n = useI18n();
  const { dict } = i18n;
  const t = dict.departures;
  const [state, action, pending] = useActionState<DepartureFormState, FormData>(scheduleDeparture, {});
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.errors || state.success) messageRef.current?.focus();
  }, [state]);
  const e = (state.errors ?? {}) as Record<string, string[] | undefined>;

  const fieldError = (id: string, name: string) =>
    e[name]?.length ? (
      <p id={id} className="mt-1.5 text-sm font-semibold text-danger">
        {i18n.msg(e[name]![0])}
      </p>
    ) : null;

  const star = (
    <span aria-hidden="true" className="text-danger">
      {" "}*
    </span>
  );

  return (
    <form action={action} noValidate className="space-y-5" key={state.success ? JSON.stringify(state.success) : "form"}>
      {(state.errors || state.success) && (
        <div
          ref={messageRef}
          tabIndex={-1}
          role={state.errors ? "alert" : "status"}
          className={state.errors ? "alert alert-danger" : "alert alert-ok"}
        >
          {state.errors ? i18n.msg(state.message) : i18n.msg(state.success)}
        </div>
      )}

      {employees.length === 0 ? (
        <p className="text-muted">{t.noEmployee}</p>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="userId">
                {t.employee}
                {star}
              </label>
              <select
                id="userId"
                name="userId"
                required
                defaultValue=""
                aria-invalid={e.userId ? true : undefined}
                aria-describedby={e.userId ? "userId-error" : undefined}
              >
                <option value="" disabled>
                  {t.chooseEmployee}
                </option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
              {fieldError("userId-error", "userId")}
            </div>

            <div>
              <label htmlFor="closeAt">
                {t.closeAt}
                {star}
              </label>
              <input
                id="closeAt"
                name="closeAt"
                type="date"
                min={today}
                required
                aria-invalid={e.closeAt ? true : undefined}
                aria-describedby={e.closeAt ? "closeAt-error closeAt-hint" : "closeAt-hint"}
              />
              <p id="closeAt-hint" className="mt-1 text-sm text-muted">
                {t.closeHint}
              </p>
              {fieldError("closeAt-error", "closeAt")}
            </div>
          </div>

          <fieldset aria-describedby={e.retention ? "retention-error" : undefined}>
            <legend>
              {t.retentionLegend}
              {star}
            </legend>
            <p className="text-sm text-muted">{t.retentionHint}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {RETENTIONS.map((key) => (
                <div
                  key={key}
                  className="flex gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
                >
                  <input
                    type="radio"
                    id={`retention-${key}`}
                    name="retention"
                    value={key}
                    defaultChecked={key === "STANDARD"}
                    aria-describedby={`retention-${key}-help`}
                    className="mt-1"
                  />
                  <div>
                    <label htmlFor={`retention-${key}`}>{dict.retention[key].label}</label>
                    <p id={`retention-${key}-help`} className="text-sm text-muted">
                      {dict.retention[key].help}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            {fieldError("retention-error", "retention")}
          </fieldset>

          <div>
            <label htmlFor="reason">
              {t.reason} <span className="font-normal text-muted">({dict.common.optional})</span>
            </label>
            <input id="reason" name="reason" />
          </div>

          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? dict.common.saving : t.submit}
          </button>
        </>
      )}
    </form>
  );
}
