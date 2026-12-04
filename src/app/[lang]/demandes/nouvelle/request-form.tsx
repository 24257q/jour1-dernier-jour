"use client";

import { useActionState, useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { createRequest, type RequestFormState } from "@/app/actions/requests";
import { EQUIPMENT_OPTIONS } from "@/lib/equipment";
import { useI18n } from "@/i18n/client";

type Manager = { id: string; name: string };
type FieldName = "fullName" | "email" | "personalEmail" | "jobTitle" | "department" | "startDate" | "managerId" | "comment";

export function RequestForm({ managers }: { managers: Manager[] }) {
  const i18n = useI18n();
  const f = i18n.dict.form;
  const [state, action, pending] = useActionState<RequestFormState, FormData>(createRequest, {});
  const summaryRef = useRef<HTMLDivElement>(null);

  // En cas d'erreur, le focus va sur le récapitulatif des erreurs (WCAG 3.3.1).
  useEffect(() => {
    if (state.errors) summaryRef.current?.focus();
  }, [state]);

  const errors = (state.errors ?? {}) as Record<string, string[] | undefined>;
  const v = state.values ?? {};
  const value = (name: string) => (typeof v[name] === "string" ? (v[name] as string) : undefined);
  const selectedEquipment = Array.isArray(v.equipment) ? v.equipment : ["Ordinateur portable"];

  const labels: Record<string, string> = {
    fullName: f.fullName,
    email: f.email,
    personalEmail: f.personalEmail,
    jobTitle: f.jobTitle,
    department: f.department,
    startDate: f.startDate,
    managerId: f.managerId,
    equipment: f.equipment,
    comment: f.comment,
  };

  const fieldProps = (name: FieldName) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  const label = (name: FieldName, optional?: boolean) => (
    <label htmlFor={name}>
      {labels[name]}{" "}
      {optional ? (
        <span className="font-normal text-muted">({i18n.dict.common.optional})</span>
      ) : (
        <span aria-hidden="true" className="text-danger">
          *
        </span>
      )}
    </label>
  );

  const fieldError = (name: FieldName) =>
    errors[name]?.length ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm font-semibold text-danger">
        {i18n.msg(errors[name]![0])}
      </p>
    ) : null;

  return (
    // key : remonte le formulaire après chaque envoi pour réafficher les valeurs saisies
    <form action={action} noValidate className="mt-5 space-y-4 sm:mt-8 sm:space-y-6" key={JSON.stringify(state.values ?? {})}>
      {state.errors && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="alert alert-danger">
          <h2 className="font-semibold">{i18n.msg(state.message)}</h2>
          <ul className="mt-2 list-disc ps-5">
            {Object.entries(errors).map(([name, messages]) => (
              <li key={name}>
                <a href={`#${name === "equipment" ? "equipment-legend" : name}`} className="underline">
                  {labels[name]} : {i18n.msg(messages?.[0])}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-sm text-muted">{f.requiredNote}</p>

      <section aria-labelledby="sec-person" className="card card-pad">
        <h2 id="sec-person" className="section-title">
          {f.sectionPerson}
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            {label("fullName")}
            <input {...fieldProps("fullName")} required autoComplete="off" defaultValue={value("fullName")} />
            {fieldError("fullName")}
          </div>
          <div>
            {label("email")}
            <input {...fieldProps("email")} type="email" dir="ltr" required autoComplete="off" defaultValue={value("email")} />
            {fieldError("email")}
          </div>
          <div className="sm:col-span-2">
            {label("personalEmail", true)}
            <p id="personalEmail-hint" className="text-sm text-muted">
              {f.personalEmailHint}
            </p>
            <input
              {...fieldProps("personalEmail")}
              aria-describedby={[errors.personalEmail ? "personalEmail-error" : "", "personalEmail-hint"].filter(Boolean).join(" ")}
              type="email"
              dir="ltr"
              autoComplete="off"
              defaultValue={value("personalEmail")}
            />
            {fieldError("personalEmail")}
          </div>
        </div>
      </section>

      <section aria-labelledby="sec-job" className="card card-pad">
        <h2 id="sec-job" className="section-title">
          {f.sectionJob}
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            {label("jobTitle")}
            <input {...fieldProps("jobTitle")} required defaultValue={value("jobTitle")} />
            {fieldError("jobTitle")}
          </div>
          <div>
            {label("department")}
            <input {...fieldProps("department")} required defaultValue={value("department")} />
            {fieldError("department")}
          </div>
          <div>
            {label("startDate")}
            <input {...fieldProps("startDate")} type="date" required defaultValue={value("startDate")} />
            {fieldError("startDate")}
          </div>
          <div>
            {label("managerId")}
            <select {...fieldProps("managerId")} required defaultValue={value("managerId") ?? ""}>
              <option value="" disabled>
                {f.chooseManager}
              </option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {fieldError("managerId")}
          </div>
        </div>
      </section>

      <section aria-labelledby="sec-equipment" className="card card-pad">
        <h2 id="sec-equipment" className="section-title">
          {f.sectionEquipment}
        </h2>
        <fieldset className="mt-4">
          <legend id="equipment-legend" tabIndex={-1}>
            {f.equipment}
          </legend>
          <p className="text-sm text-muted">{f.equipmentHint}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {EQUIPMENT_OPTIONS.map((item, i) => (
              <label
                key={item}
                htmlFor={`equipment-${i}`}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 font-normal transition-colors hover:border-line-strong has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
              >
                <input
                  type="checkbox"
                  id={`equipment-${i}`}
                  name="equipment"
                  value={item}
                  defaultChecked={selectedEquipment.includes(item)}
                />
                {i18n.equipment(item)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-5">
          {label("comment", true)}
          <textarea {...fieldProps("comment")} rows={3} defaultValue={value("comment")} />
          {fieldError("comment")}
        </div>
      </section>

      <button type="submit" disabled={pending} className="btn btn-primary h-12 px-6">
        {pending ? i18n.dict.common.sending : f.submit}
        {!pending && <Send aria-hidden="true" size={17} className="rtl:-scale-x-100" />}
      </button>
    </form>
  );
}
