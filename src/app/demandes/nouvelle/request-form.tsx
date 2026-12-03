"use client";

import { useActionState, useEffect, useRef } from "react";
import { createRequest, type RequestFormState } from "@/app/actions/requests";
import { EQUIPMENT_OPTIONS } from "@/lib/equipment";

type Manager = { id: string; name: string };

const FIELD_LABELS: Record<string, string> = {
  fullName: "Nom complet",
  email: "Adresse e-mail professionnelle",
  jobTitle: "Poste",
  department: "Service",
  startDate: "Date d'arrivée",
  managerId: "Manager",
  equipment: "Matériel",
  comment: "Commentaire",
};

const inputClass =
  "mt-1 block w-full rounded-md border border-slate-500 px-3 py-2 aria-[invalid=true]:border-red-700 aria-[invalid=true]:border-2";

/** Message d'erreur d'un champ, relié au champ par aria-describedby. */
function FieldError({ name, messages }: { name: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={`${name}-error`} className="mt-1 text-sm font-medium text-red-700">
      {messages[0]}
    </p>
  );
}

export function RequestForm({ managers }: { managers: Manager[] }) {
  const [state, action, pending] = useActionState<RequestFormState, FormData>(createRequest, {});
  const summaryRef = useRef<HTMLDivElement>(null);

  // En cas d'erreur, le focus va sur le récapitulatif des erreurs (WCAG 3.3.1).
  useEffect(() => {
    if (state.errors) summaryRef.current?.focus();
  }, [state]);

  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const value = (name: string) => (typeof v[name] === "string" ? (v[name] as string) : undefined);
  const selectedEquipment = Array.isArray(v.equipment) ? v.equipment : ["Ordinateur portable"];

  const fieldProps = (name: keyof typeof errors) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    // key : remonte le formulaire après chaque envoi pour réafficher les valeurs saisies
    <form action={action} noValidate className="mt-8 space-y-6" key={JSON.stringify(state.values ?? {})}>
      {state.errors && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-md border-2 border-red-700 bg-red-50 p-4 text-red-800"
        >
          <h2 className="font-semibold">{state.message}</h2>
          <ul className="mt-2 list-disc pl-5">
            {Object.entries(errors).map(([name, messages]) => (
              <li key={name}>
                <a href={`#${name === "equipment" ? "equipment-legend" : name}`} className="underline">
                  {FIELD_LABELS[name]} : {messages?.[0]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-sm text-muted">
        Les champs marqués d&apos;un astérisque (<span aria-hidden="true">*</span>
        <span className="sr-only">astérisque</span>) sont obligatoires.
      </p>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="font-medium">
            Nom complet <span aria-hidden="true">*</span>
          </label>
          <input {...fieldProps("fullName")} required autoComplete="off" defaultValue={value("fullName")} className={inputClass} />
          <FieldError name="fullName" messages={errors.fullName} />
        </div>

        <div>
          <label htmlFor="email" className="font-medium">
            Adresse e-mail professionnelle <span aria-hidden="true">*</span>
          </label>
          <input {...fieldProps("email")} type="email" required autoComplete="off" defaultValue={value("email")} className={inputClass} />
          <FieldError name="email" messages={errors.email} />
        </div>

        <div>
          <label htmlFor="jobTitle" className="font-medium">
            Poste <span aria-hidden="true">*</span>
          </label>
          <input {...fieldProps("jobTitle")} required defaultValue={value("jobTitle")} className={inputClass} />
          <FieldError name="jobTitle" messages={errors.jobTitle} />
        </div>

        <div>
          <label htmlFor="department" className="font-medium">
            Service <span aria-hidden="true">*</span>
          </label>
          <input {...fieldProps("department")} required defaultValue={value("department")} className={inputClass} />
          <FieldError name="department" messages={errors.department} />
        </div>

        <div>
          <label htmlFor="startDate" className="font-medium">
            Date d&apos;arrivée <span aria-hidden="true">*</span>
          </label>
          <input {...fieldProps("startDate")} type="date" required defaultValue={value("startDate")} className={inputClass} />
          <FieldError name="startDate" messages={errors.startDate} />
        </div>

        <div>
          <label htmlFor="managerId" className="font-medium">
            Manager <span aria-hidden="true">*</span>
          </label>
          <select {...fieldProps("managerId")} required defaultValue={value("managerId") ?? ""} className={inputClass}>
            <option value="" disabled>
              Choisir un manager
            </option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <FieldError name="managerId" messages={errors.managerId} />
        </div>
      </div>

      <fieldset>
        <legend id="equipment-legend" tabIndex={-1} className="font-medium">
          Matériel à préparer
        </legend>
        <p className="text-sm text-muted">L&apos;équipe IT vérifiera sa disponibilité.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {EQUIPMENT_OPTIONS.map((item, i) => (
            <div key={item} className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`equipment-${i}`}
                name="equipment"
                value={item}
                defaultChecked={selectedEquipment.includes(item)}
                className="h-5 w-5"
              />
              <label htmlFor={`equipment-${i}`}>{item}</label>
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="comment" className="font-medium">
          Commentaire <span className="font-normal text-muted">(facultatif)</span>
        </label>
        <textarea {...fieldProps("comment")} rows={3} defaultValue={value("comment")} className={inputClass} />
        <FieldError name="comment" messages={errors.comment} />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Envoi en cours…" : "Envoyer la demande"}
      </button>
    </form>
  );
}
