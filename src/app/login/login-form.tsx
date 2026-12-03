"use client";

import { useActionState, useEffect, useRef } from "react";
import { login, type FormState } from "@/app/actions/auth";
import { Field } from "@/components/field";

export function LoginForm() {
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
          {state.error}
        </div>
      )}
      <Field id="email" label="Adresse e-mail" errors={state.fieldErrors?.email}>
        {(p) => <input {...p} type="email" autoComplete="username" defaultValue={state.email} />}
      </Field>
      <Field id="password" label="Mot de passe" errors={state.fieldErrors?.password}>
        {(p) => <input {...p} type="password" autoComplete="current-password" />}
      </Field>
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
