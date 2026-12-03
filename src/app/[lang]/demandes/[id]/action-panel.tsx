"use client";

import { useActionState, useEffect, useRef } from "react";
import { transitionRequest, type TransitionState } from "@/app/actions/requests";
import { ACTIONS_REQUIRING_NOTE, type RequestAction } from "@/lib/workflow";
import { useI18n } from "@/i18n/client";

const BUTTON_STYLES: Record<RequestAction, string> = {
  START_REVIEW: "btn-primary",
  APPROVE: "btn-primary",
  REJECT: "btn-danger",
  PAUSE: "btn-secondary",
  RESUME: "btn-primary",
};

/** Boutons d'action disponibles pour le rôle connecté, avec motif si nécessaire. */
export function ActionPanel({ requestId, actions }: { requestId: string; actions: RequestAction[] }) {
  const i18n = useI18n();
  const { dict, format } = i18n;
  const [state, formAction, pending] = useActionState<TransitionState, FormData>(transitionRequest, {});
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  const noteActions = actions.filter((a) => ACTIONS_REQUIRING_NOTE.includes(a));
  const noteHint = noteActions.map((a) => `« ${dict.actions[a]} »`).join(dict.detail.noteOr);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="requestId" value={requestId} />

      {state.error && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="alert alert-danger">
          {i18n.msg(state.error)}
        </p>
      )}

      {noteActions.length > 0 && (
        <div>
          <label htmlFor="note">{dict.detail.note}</label>
          <p id="note-hint" className="text-sm text-muted">
            {format(dict.detail.noteHint, { actions: noteHint })}
          </p>
          <textarea id="note" name="note" rows={2} aria-describedby="note-hint" />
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
            {dict.actions[action]}
          </button>
        ))}
      </div>
      {pending && (
        <p role="status" className="text-sm text-muted">
          {dict.common.saving}
        </p>
      )}
    </form>
  );
}
