"use client";

import { useI18n } from "@/i18n/client";

/** Champ de formulaire accessible : étiquette, aide et erreur reliées au champ. */
export function Field({
  id,
  label,
  hint,
  errors,
  required,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  errors?: string[];
  required?: boolean;
  optional?: boolean;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
    required?: boolean;
  }) => React.ReactNode;
}) {
  const i18n = useI18n();
  const describedBy = [hint && `${id}-hint`, errors?.length && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id}>
        {label}
        {required && <span className="font-normal text-muted"> ({i18n.dict.common.required})</span>}
        {optional && <span className="font-normal text-muted"> ({i18n.dict.common.optional})</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {children({
        id,
        name: id,
        "aria-invalid": errors?.length ? true : undefined,
        "aria-describedby": describedBy,
        required,
      })}
      {errors?.length ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-danger">
          {i18n.msg(errors[0])}
        </p>
      ) : null}
    </div>
  );
}
