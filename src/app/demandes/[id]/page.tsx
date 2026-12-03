import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { LiveRefresh } from "@/components/live-refresh";
import { StatusBadge, REQUEST_STATUS_INFO } from "@/components/status-badge";
import { requireUser } from "@/lib/dal";
import { getVisibleRequest } from "@/lib/requests";
import { ROLE_INFO } from "@/lib/roles";
import { availableActions, PROGRESS_STEPS } from "@/lib/workflow";
import type { RequestStatus } from "@/generated/prisma/enums";
import { ActionPanel } from "./action-panel";

export const metadata: Metadata = { title: "Suivi de la demande – Jour 1 – Dernier jour" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });

/** Position de chaque statut dans la barre de progression. */
const STEP_INDEX: Record<RequestStatus, number> = {
  SUBMITTED: 0,
  IN_REVIEW: 1,
  PAUSED: 1,
  APPROVED: 2,
  REJECTED: 2,
};

function Progress({ status }: { status: RequestStatus }) {
  const current = STEP_INDEX[status];
  return (
    <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="Avancement de la demande">
      {PROGRESS_STEPS.map((step, i) => {
        // L'étape courante prend le libellé réel (« En pause », « Refusée »).
        const label = i === current ? REQUEST_STATUS_INFO[status].label : step.label;
        const done = i < current;
        const isCurrent = i === current;
        const blocked = isCurrent && (status === "PAUSED" || status === "REJECTED");
        return (
          <li key={step.status} aria-current={isCurrent ? "step" : undefined}>
            <div
              className={`h-2 rounded-full ${
                blocked
                  ? status === "PAUSED"
                    ? "bg-amber-500"
                    : "bg-red-700"
                  : done || isCurrent
                    ? "bg-primary"
                    : "bg-slate-200"
              }`}
            />
            <p className={`mt-2 text-sm ${isCurrent ? "font-semibold" : "text-muted"}`}>
              {label}
              <span className="sr-only">
                {done ? " (terminée)" : isCurrent ? " (étape actuelle)" : " (à venir)"}
              </span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

async function RequestDetail({ params, searchParams }: PageProps<"/demandes/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const { nouvelle } = await searchParams;

  const request = await getVisibleRequest(id, user);
  if (!request) notFound();

  const actions = availableActions(request.status, user.role);

  return (
    <>
      <LiveRefresh />
      {nouvelle && (
        <p role="status" className="mt-6 rounded-md border border-green-700 bg-green-50 px-4 py-3 text-green-800">
          Demande envoyée. Elle est maintenant visible par les administrateurs.
        </p>
      )}

      <h1 className="mt-4 text-3xl font-bold">{request.fullName}</h1>
      <p className="mt-1 text-muted">
        {request.jobTitle} · {request.department}
      </p>

      <section aria-labelledby="status-title" className="mt-8 rounded-lg border border-border p-6">
        <h2 id="status-title" className="text-xl font-semibold">
          Où en est la demande ?
        </h2>
        {/* aria-live : les lecteurs d'écran annoncent le changement de statut */}
        <p aria-live="polite" className="mt-3">
          Statut actuel : <StatusBadge status={request.status} />
        </p>
        {request.status === "PAUSED" && request.pauseReason && (
          <p className="mt-3 text-amber-900">Motif de la pause : {request.pauseReason}</p>
        )}
        {request.status === "REJECTED" && request.decisionNote && (
          <p className="mt-3 text-red-800">Motif du refus : {request.decisionNote}</p>
        )}
        {request.status === "APPROVED" && request.createdUser && (
          <p className="mt-3 text-green-800">
            Compte créé. Identifiant : <strong>{request.createdUser.email}</strong>
          </p>
        )}
        <Progress status={request.status} />
        <p className="mt-4 text-sm text-muted">Cette page se met à jour automatiquement.</p>
      </section>

      {actions.length > 0 && (
        <section aria-labelledby="actions-title" className="mt-8 rounded-lg border border-border p-6">
          <h2 id="actions-title" className="text-xl font-semibold">
            Actions ({ROLE_INFO[user.role].label})
          </h2>
          <div className="mt-4">
            <ActionPanel requestId={request.id} actions={actions} />
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section aria-labelledby="details-title">
          <h2 id="details-title" className="text-xl font-semibold">
            Détails
          </h2>
          <dl className="mt-4 space-y-3">
            {[
              ["E-mail", request.email],
              ["Arrivée prévue", dateFormat.format(request.startDate)],
              ["Manager", request.manager.name],
              ["Demandée par", request.requester.name],
              ["Traitée par", request.reviewer?.name ?? "Pas encore attribuée"],
              ["Matériel", request.equipment.length ? request.equipment.join(", ") : "Aucun"],
              ...(request.comment ? [["Commentaire", request.comment]] : []),
            ].map(([term, desc]) => (
              <div key={term}>
                <dt className="text-sm text-muted">{term}</dt>
                <dd>{desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="history-title">
          <h2 id="history-title" className="text-xl font-semibold">
            Historique
          </h2>
          <ol className="mt-4 space-y-4 border-l-2 border-border pl-5">
            {request.events.map((event) => (
              <li key={event.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-primary"
                />
                <p className="font-medium">
                  {event.fromStatus
                    ? `${REQUEST_STATUS_INFO[event.fromStatus].label} → ${REQUEST_STATUS_INFO[event.toStatus].label}`
                    : REQUEST_STATUS_INFO[event.toStatus].label}
                </p>
                <p className="text-sm text-muted">
                  {event.actor
                    ? `${event.actor.name} (${ROLE_INFO[event.actor.role].label})`
                    : "Système"}
                  {" · "}
                  <time dateTime={event.createdAt.toISOString()}>
                    {dateTimeFormat.format(event.createdAt)}
                  </time>
                </p>
                {event.note && <p className="mt-1">« {event.note} »</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

export default function RequestPage(props: PageProps<"/demandes/[id]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link href="/demandes" className="text-sm text-primary underline underline-offset-2">
        Retour aux demandes
      </Link>
      <Suspense fallback={<Loading label="Chargement de la demande…" />}>
        <RequestDetail {...props} />
      </Suspense>
    </div>
  );
}
