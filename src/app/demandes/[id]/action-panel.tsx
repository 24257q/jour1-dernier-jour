"use client";

import { useActionState, useEffect, useRef } from "react";
import { transitionRequest, type TransitionState } from "@/app/actions/requests";
import {
  ACTION_LABELS,
  ACTIONS_REQUIRING_NOTE,
  type RequestAction,
} from "@/lib/workflow";

const BUTTON_STYLES: Record<RequestAction, string> = {
  START_REVIEW: "btn-primary",
  APPROVE: "btn-primary",
  REJECT: "btn-danger",
  PAUSE: "btn-secondary",
  RESUME: "btn-primary",
};

/** Boutons d'action disponibles pour le rôle connecté, avec motif si nécessaire. */
export function ActionPanel({ requestId, actions }: { requestId: string; actions: RequestAction[] }) {
  const [state, formAction, pending] = useActionState<TransitionState, FormData>(
    transitionRequest,
    {},
  );
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  const needsNote = actions.some((a) => ACTIONS_REQUIRING_NOTE.includes(a));
  const noteHint = actions
    .filter((a) => ACTIONS_REQUIRING_NOTE.includes(a))
    .map((a) => ACTION_LABELS[a].toLowerCase())
    .join(" ou ");

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="requestId" value={requestId} />

      {state.error && (
        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="alert alert-danger"
        >
          {state.error}
        </p>
      )}

      {needsNote && (
        <div>
          <label htmlFor="note" className="font-medium">
            Motif
          </label>
          <p id="note-hint" className="text-sm text-muted">
            Obligatoire pour {noteHint}. Visible dans l&apos;historique.
          </p>
          <textarea
            id="note"
            name="note"
            rows={2}
            aria-describedby="note-hint"
            className=""
          />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {actions.map((action) => (
          <button
            key={action}
            type="submit"
            name="action"
            value={action}
            disabled={pending}
            className={`btn ${BUTTON_STYLES[action]}`}
          >
            {ACTION_LABELS[action]}
          </button>
        ))}
      </div>
      {pending && (
        <p role="status" className="text-sm text-muted">
          Enregistrement…
        </p>
      )}
    </form>
  );
}
