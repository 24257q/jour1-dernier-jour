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
import { Track, type TrackState } from "@/components/lifeline";
import { ActivationLink } from "@/components/activation-link";

export const metadata: Metadata = { title: "Suivi de la demande – Jour 1 – Dernier jour" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });

/** Position de chaque statut dans la ligne de suivi. */
const STEP_INDEX: Record<RequestStatus, number> = {
  SUBMITTED: 0,
  IN_REVIEW: 1,
  PAUSED: 1,
  APPROVED: 2,
  REJECTED: 2,
};

function Progress({ status, activated }: { status: RequestStatus; activated: boolean }) {
  const current = STEP_INDEX[status];
  const steps: { key: string; label: string; state: TrackState }[] = PROGRESS_STEPS.map((step, i) => {
    // L'étape courante prend le libellé réel (« En pause », « Refusée »).
    const label = i === current ? REQUEST_STATUS_INFO[status].label : step.label;
    let state: TrackState = i < current ? "done" : i === current ? "current" : "todo";
    if (i === current && (status === "PAUSED" || status === "REJECTED")) state = "blocked";
    if (i === current && status === "APPROVED") state = "done";
    return { key: step.status, label, state };
  });
  if (status !== "REJECTED") {
    steps.push({
      key: "ACTIVATED",
      label: "Compte activé",
      state: activated ? "done" : status === "APPROVED" ? "current" : "todo",
    });
  }
  return (
    <div className="mt-7">
      <Track label="Avancement de la demande" steps={steps} />
    </div>
  );
}

async function RequestDetail({ params, searchParams }: PageProps<"/demandes/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const { nouvelle } = await searchParams;

  const request = await getVisibleRequest(id, user);
  if (!request) notFound();

  const actions = availableActions(request.status, user.role);
  const created = request.createdUser;
  const activated = Boolean(created?.passwordHash);
  const showLink =
    (user.role === "HR" || user.role === "ADMIN") &&
    created?.activationToken &&
    created.activationExpires &&
    created.activationExpires > new Date();

  return (
    <>
      {nouvelle && (
        <p role="status" className="mt-6 alert alert-ok">
          Demande envoyée. Elle est maintenant visible par les administrateurs.
        </p>
      )}

      <h1 className="page-title mt-4">{request.fullName}</h1>
      <p className="mt-2 text-lg text-muted">
        {request.jobTitle} · {request.department}
      </p>

      <section aria-labelledby="status-title" className="mt-8 panel">
        <h2 id="status-title" className="section-title">
          Où en est la demande ?
        </h2>
        {/* aria-live : les lecteurs d'écran annoncent le changement de statut */}
        <p aria-live="polite" className="mt-3">
          Statut actuel : <StatusBadge status={request.status} />
        </p>
        {request.status === "PAUSED" && request.pauseReason && (
          <p className="mt-3 font-medium text-warn-ink">Motif de la pause : {request.pauseReason}</p>
        )}
        {request.status === "REJECTED" && request.decisionNote && (
          <p className="mt-3 text-danger">Motif du refus : {request.decisionNote}</p>
        )}
        {request.status === "APPROVED" && created && (
          <p className="mt-3">
            Compte créé. Identifiant : <strong>{created.email}</strong>.{" "}
            {activated ? "Le collaborateur a activé son compte." : "En attente d'activation par le collaborateur."}
          </p>
        )}
        <Progress status={request.status} activated={activated} />
        <div className="mt-4">
          <LiveRefresh />
        </div>
      </section>

      {showLink && (
        <section aria-labelledby="activation-title" className="mt-8 panel border-2 border-primary">
          <h2 id="activation-title" className="section-title">
            Lien d&apos;activation à transmettre
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Envoyez ce lien personnel à {request.fullName}. Il permet de choisir son mot de
            passe, ne sert qu&apos;une fois et expire le {dateFormat.format(created!.activationExpires!)}.
          </p>
          <div className="mt-4">
            <ActivationLink token={created!.activationToken!} name={request.fullName} />
          </div>
        </section>
      )}

      {actions.length > 0 && (
        <section aria-labelledby="actions-title" className="mt-8 panel">
          <h2 id="actions-title" className="section-title">
            Actions ({ROLE_INFO[user.role].label})
          </h2>
          <div className="mt-4">
            <ActionPanel requestId={request.id} actions={actions} />
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section aria-labelledby="details-title">
          <h2 id="details-title" className="section-title">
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
          <h2 id="history-title" className="section-title">
            Historique
          </h2>
          <ol className="mt-4 space-y-4 border-l-2 border-border pl-5">
            {request.events.map((event) => (
              <li key={event.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary"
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
    <div className="page">
      <Link href="/demandes" className="text-sm link">
        Retour aux demandes
      </Link>
      <Suspense fallback={<Loading label="Chargement de la demande…" />}>
        <RequestDetail {...props} />
      </Suspense>
    </div>
  );
}
