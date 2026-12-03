/** Champ de formulaire accessible : étiquette, aide et erreur reliées au champ. */
export function Field({
  id,
  label,
  hint,
  errors,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  errors?: string[];
  required?: boolean;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
    required?: boolean;
  }) => React.ReactNode;
}) {
  const describedBy = [hint && `${id}-hint`, errors?.length && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id}>
        {label}
        {required && <span className="font-normal text-muted"> (obligatoire)</span>}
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
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
