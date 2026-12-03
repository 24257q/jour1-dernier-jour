"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { login, type FormState } from "@/app/actions/auth";
import { Field } from "@/components/field";
import { useI18n } from "@/i18n/client";

export function LoginForm() {
  const i18n = useI18n();
  const d = i18n.dict;
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const errorRef = useRef<HTMLDivElement>(null);

  // En cas d'erreur, le focus va au message pour qu'il soit lu tout de suite.
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="alert alert-danger">
          {i18n.msg(state.error)}
        </div>
      )}
      <Field id="email" label={d.login.email} errors={state.fieldErrors?.email}>
        {(p) => <input {...p} type="email" dir="ltr" autoComplete="username" defaultValue={state.email} />}
      </Field>
      <Field id="password" label={d.login.password} errors={state.fieldErrors?.password}>
        {(p) => <input {...p} type="password" dir="ltr" autoComplete="current-password" />}
      </Field>
      <button type="submit" disabled={pending} className="btn btn-primary h-12 w-full text-base">
        {pending ? d.login.pending : d.login.submit}
        {!pending && <ArrowRight aria-hidden="true" size={18} className="rtl:-scale-x-100" />}
      </button>
    </form>
  );
}

/** Bouton « Utiliser » : remplit l'adresse e-mail et place le focus sur le mot de passe. */
export function UseDemoEmail({ email }: { email: string }) {
  const { dict, format } = useI18n();
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      aria-label={format(dict.login.useLabel, { email })}
      onClick={() => {
        const input = document.getElementById("email") as HTMLInputElement | null;
        if (input) input.value = email;
        document.getElementById("password")?.focus();
      }}
    >
      {dict.login.use}
    </button>
  );
}
