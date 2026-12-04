import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, History, KeyRound, MailCheck, MailWarning, Send } from "lucide-react";
import { resendActivationEmail } from "@/app/actions/requests";
import { Loading } from "@/components/loading";
import { LiveRefresh } from "@/components/live-refresh";
import { Avatar, Badge, STATUS_TONE } from "@/components/status-badge";
import { requireUser } from "@/lib/dal";
import { getVisibleRequest } from "@/lib/requests";
import { availableActions, PROGRESS_STEPS } from "@/lib/workflow";
import type { RequestStatus } from "@/generated/prisma/enums";
import { ActionPanel } from "./action-panel";
import { Track, type TrackState } from "@/components/lifeline";
import { ActivationLink } from "@/components/activation-link";
import { getI18n } from "@/i18n/server";
import type { Translator } from "@/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.request };
}

/** Position de chaque statut dans la ligne de suivi. */
const STEP_INDEX: Record<RequestStatus, number> = {
  SUBMITTED: 0,
  IN_REVIEW: 1,
  PAUSED: 1,
  APPROVED: 2,
  REJECTED: 2,
};

function Progress({ status, activated, i18n }: { status: RequestStatus; activated: boolean; i18n: Translator }) {
  const { dict } = i18n;
  const current = STEP_INDEX[status];
  const steps: { key: string; label: string; state: TrackState }[] = PROGRESS_STEPS.map((step, i) => {
    // L'étape courante prend le libellé réel (« En pause », « Refusée »).
    const label = dict.status[i === current ? status : step];
    let state: TrackState = i < current ? "done" : i === current ? "current" : "todo";
    if (i === current && (status === "PAUSED" || status === "REJECTED")) state = "blocked";
    if (i === current && status === "APPROVED") state = "done";
    return { key: step, label, state };
  });
  if (status !== "REJECTED") {
    steps.push({
      key: "ACTIVATED",
      label: dict.detail.stepActivated,
      state: activated ? "done" : status === "APPROVED" ? "current" : "todo",
    });
  }
  return <Track label={dict.detail.progress} steps={steps} stateText={dict.track} />;
}

/** Où en est l'envoi du lien par e-mail, avec un bouton pour le renvoyer. */
function EmailStatus({
  user,
  i18n,
}: {
  user: { id: string; activationEmailTo: string | null; activationEmailSentAt: Date | null; activationEmailError: string | null };
  i18n: Translator;
}) {
  const t = i18n.dict.detail;
  const to = user.activationEmailTo ?? "";
  const sent = user.activationEmailSentAt;
  const error = user.activationEmailError;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      {sent ? (
        <p className="flex items-center gap-2 text-sm font-medium text-brand">
          <MailCheck aria-hidden="true" size={17} />
          {i18n.format(t.emailSent, { to, date: sent.toISOString() })}
        </p>
      ) : error === "failed" ? (
        <p className="flex items-center gap-2 text-sm font-medium text-danger">
          <MailWarning aria-hidden="true" size={17} />
          {i18n.format(t.emailFailed, { to })}
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted">
          <MailWarning aria-hidden="true" size={17} />
          {t.emailNotConfigured}
        </p>
      )}
      {error !== "not_configured" && (
        <form action={resendActivationEmail}>
          <input type="hidden" name="userId" value={user.id} />
          <button type="submit" className="btn btn-secondary btn-sm">
            <Send aria-hidden="true" size={15} className="rtl:-scale-x-100" />
            {t.resend}
          </button>
        </form>
      )}
    </div>
  );
}

async function RequestDetail({ params, searchParams }: PageProps<"/[lang]/demandes/[id]">) {
  const [user, { id }, { nouvelle }, i18n] = await Promise.all([requireUser(), params, searchParams, getI18n()]);
  const { dict, format } = i18n;
  const t = dict.detail;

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
        <p role="status" className="alert alert-ok mt-6">
          {t.sent}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3 sm:mt-6 sm:gap-4">
        <Avatar name={request.fullName} className="h-11 w-11 bg-night text-white sm:h-14 sm:w-14 sm:text-lg" />
        <div>
          <h1 className="page-title">{request.fullName}</h1>
          <p className="mt-0.5 text-muted sm:mt-1 sm:text-lg">
            {request.jobTitle} · {request.department}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-start gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4 sm:space-y-6">
          <section aria-labelledby="status-title" className="card card-pad">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="status-title" className="section-title">
                {t.where}
              </h2>
              <LiveRefresh />
            </div>
            {/* aria-live : les lecteurs d'écran annoncent le changement d'état */}
            <p aria-live="polite" className="mt-3">
              {t.current} <Badge tone={STATUS_TONE[request.status]}>{dict.status[request.status]}</Badge>
            </p>
            {request.status === "PAUSED" && request.pauseReason && (
              <p className="mt-3 font-medium text-warn-ink">{format(t.pauseReason, { note: request.pauseReason })}</p>
            )}
            {request.status === "REJECTED" && request.decisionNote && (
              <p className="mt-3 text-danger">{format(t.rejectReason, { note: request.decisionNote })}</p>
            )}
            {request.status === "APPROVED" && created && (
              <p className="mt-3">
                {format(t.created, { email: created.email })} {activated ? t.activated : t.waiting}
              </p>
            )}
            <div className="mt-5 rounded-xl bg-surface-2 p-4 sm:mt-7 sm:rounded-2xl sm:p-5">
              <Progress status={request.status} activated={activated} i18n={i18n} />
            </div>
          </section>

          {showLink && (
            <section aria-labelledby="activation-title" className="card card-pad border-2 border-brand">
              <h2 id="activation-title" className="section-title flex items-center gap-2.5">
                <KeyRound aria-hidden="true" size={19} className="text-brand" />
                {t.linkTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-muted">
                {format(t.linkText, { name: request.fullName, date: created!.activationExpires!.toISOString() })}
              </p>
              <EmailStatus user={created!} i18n={i18n} />
              <div className="mt-4">
                <ActivationLink token={created!.activationToken!} name={request.fullName} />
              </div>
            </section>
          )}

          {actions.length > 0 && (
            <section aria-labelledby="actions-title" className="card card-pad">
              <h2 id="actions-title" className="section-title">
                {format(t.actionsTitle, { role: dict.roles[user.role].label })}
              </h2>
              <div className="mt-4">
                <ActionPanel requestId={request.id} actions={actions} />
              </div>
            </section>
          )}

          <section aria-labelledby="history-title" className="card card-pad">
            <h2 id="history-title" className="section-title flex items-center gap-2.5">
              <History aria-hidden="true" size={19} className="text-brand" />
              {t.history}
            </h2>
            <ol className="mt-5 space-y-5 border-s-2 border-line ps-6">
              {request.events.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -start-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-[3px] border-surface bg-brand ring-1 ring-brand"
                  />
                  <p className="font-medium">
                    {event.fromStatus
                      ? `${dict.status[event.fromStatus]} → ${dict.status[event.toStatus]}`
                      : dict.status[event.toStatus]}
                  </p>
                  <p className="text-sm text-muted">
                    {event.actor ? `${event.actor.name} (${dict.roles[event.actor.role].label})` : t.system}
                    {" · "}
                    <time dateTime={event.createdAt.toISOString()}>{i18n.dateTime(event.createdAt)}</time>
                  </p>
                  {event.note && <p className="mt-1.5 rounded-xl bg-surface-2 px-3.5 py-2">« {event.note} »</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section aria-labelledby="details-title" className="card card-pad lg:sticky lg:top-24">
          <h2 id="details-title" className="section-title">
            {t.details}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:grid-cols-1 sm:gap-4">
            {[
              [t.email, request.email],
              ...(request.personalEmail ? [[dict.form.personalEmail, request.personalEmail]] : []),
              [t.start, i18n.day(request.startDate)],
              [t.manager, request.manager.name],
              [t.by, request.requester.name],
              [t.reviewer, request.reviewer?.name ?? t.unassigned],
              [t.equipment, i18n.list(request.equipment)],
              ...(request.comment ? [[t.comment, request.comment]] : []),
            ].map(([term, desc]) => (
              <div key={term}>
                <dt className="text-sm text-muted">{term}</dt>
                <dd className="font-medium break-words">{desc}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

export default async function RequestPage(props: PageProps<"/[lang]/demandes/[id]">) {
  const { dict } = await getI18n();
  return (
    <div className="page">
      <Link href="/demandes" className="link inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft aria-hidden="true" size={15} className="rtl:-scale-x-100" />
        {dict.requests.back}
      </Link>
      <Suspense fallback={<Loading label={dict.common.loading} />}>
        <RequestDetail {...props} />
      </Suspense>
    </div>
  );
}
