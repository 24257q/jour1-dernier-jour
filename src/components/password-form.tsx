"use client";

import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions/auth";
import { Field } from "@/components/field";
import { useI18n } from "@/i18n/client";
import { Ez } from "@/components/easy";
import { PasswordInput } from "@/components/password-input";

/** Formulaire « nouveau mot de passe » (activation ou changement). */
export function PasswordForm({
  action: serverAction,
  hidden,
  askCurrent,
  submitLabel,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  askCurrent?: boolean;
  submitLabel: string;
}) {
  const i18n = useI18n();
  const d = i18n.dict;
  const [state, action, pending] = useActionState<FormState, FormData>(serverAction, {});
  const msgRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.error || state.success) msgRef.current?.focus();
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      {(state.error || state.success) && (
        <div
          ref={msgRef}
          tabIndex={-1}
          role={state.error ? "alert" : "status"}
          className={`alert ${state.error ? "alert-danger" : "alert-ok"}`}
        >
          {i18n.msg(state.error ?? state.success)}
        </div>
      )}
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {askCurrent && (
        <Field id="current" label={d.password.current} required errors={state.fieldErrors?.current}>
          {(p) => <PasswordInput {...p} autoComplete="current-password" />}
        </Field>
      )}
      <Field
        id="password"
        label={askCurrent ? d.password.new : d.password.choose}
        hint={<Ez {...i18n.ez("password.hint")} />}
        required
        errors={state.fieldErrors?.password}
      >
        {(p) => <PasswordInput {...p} autoComplete="new-password" />}
      </Field>
      <Field id="confirm" label={d.password.confirm} required errors={state.fieldErrors?.confirm}>
        {(p) => <PasswordInput {...p} autoComplete="new-password" />}
      </Field>
      <button type="submit" disabled={pending} className="btn btn-primary w-full sm:w-auto">
        {pending ? d.common.saving : submitLabel}
      </button>
    </form>
  );
}
