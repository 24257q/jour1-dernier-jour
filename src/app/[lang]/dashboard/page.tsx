import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bell, CalendarClock, Plus, RotateCcw } from "lucide-react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { notificationText } from "@/lib/notification-text";
import { REQUEST_STATUSES } from "@/components/status-badge";
import type { RequestStatus } from "@/generated/prisma/enums";
import { resetDemo } from "@/app/actions/auth";
import { Track, type TrackState } from "@/components/lifeline";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.dashboard };
}

/** Couleur du chiffre de chaque état (le libellé reste écrit en toutes lettres). */
const STAT_DOT: Record<RequestStatus, string> = {
  SUBMITTED: "bg-[#8a9a9e]",
  IN_REVIEW: "bg-info-ink",
  PAUSED: "bg-signal",
  APPROVED: "bg-brand",
  REJECTED: "bg-danger",
};

async function DashboardPageContent({ searchParams }: PageProps<"/[lang]/dashboard">) {
  const [user, { refus, reset }, i18n] = await Promise.all([requireUser(), searchParams, getI18n()]);
  const { dict, format } = i18n;
  const d = dict.dashboard;

  // Les rôles qui traitent les demandes voient un résumé par statut.
  const seesRequests = user.role === "HR" || user.role === "ADMIN" || user.role === "IT";
  const counts = seesRequests ? await prisma.accountRequest.groupBy({ by: ["status"], _count: true }) : [];
  const countFor = (status: RequestStatus) => counts.find((c) => c.status === status)?._count ?? 0;

  // Collaborateur : progression de l'accueil et éventuel départ planifié.
  const employee =
    user.role === "EMPLOYEE"
      ? await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            onboardingSteps: true,
            onboardingCompletedAt: true,
            closure: { select: { status: true, closeAt: true, deleteAt: true } },
          },
        })
      : null;

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  // Collaborateur : sa propre « ligne de vie ».
  const j = d.journey;
  const track: { key: string; label: string; state: TrackState; detail?: string }[] = employee
    ? (() => {
        const closure = employee.closure;
        const onboarded = Boolean(employee.onboardingCompletedAt);
        const leaving = closure?.status === "SCHEDULED";
        return [
          { key: "valide", label: j.validated, state: "done" },
          { key: "active", label: j.activated, state: "done" },
          {
            key: "accueil",
            label: j.onboarding,
            state: onboarded ? "done" : leaving ? "todo" : "current",
            detail: onboarded ? j.onboardingDone : format(j.onboardingCount, { n: employee.onboardingSteps.length }),
          },
          { key: "poste", label: j.working, state: leaving ? "done" : onboarded ? "current" : "todo" },
          {
            key: "depart",
            label: j.departure,
            state: leaving ? "current" : "todo",
            detail: leaving && closure ? format(j.departureOn, { date: closure.closeAt.toISOString() }) : undefined,
          },
        ];
      })()
    : [];

  const firstName = user.name.split(" ")[0];

  return (
    <div className="page">
      {refus && (
        <p role="alert" className="alert alert-warn mb-8">
          {d.refused}
        </p>
      )}

      <header className="on-dark surface-ink relative overflow-hidden rounded-[28px] px-6 py-9 sm:px-10 sm:py-11">
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-aqua">{format(dict.nav.space, { role: dict.roles[user.role].space })}</p>
            <h1 className="tracking-display mt-2 text-[clamp(2rem,4.5vw,3rem)] font-bold">{format(d.hello, { name: firstName })}</h1>
            <p className="mt-2 max-w-xl text-white/80">{dict.roles[user.role].you}</p>
          </div>
          {seesRequests && (
            <div className="flex flex-wrap gap-3">
              {user.role === "HR" && (
                <Link href="/demandes/nouvelle" className="btn btn-signal">
                  <Plus aria-hidden="true" size={18} />
                  {d.newRequest}
                </Link>
              )}
              <Link href="/demandes" className="btn border-white/25 text-white hover:border-white/60 hover:bg-white/5">
                {d.allRequests}
                <ArrowRight aria-hidden="true" size={17} className="rtl:-scale-x-100" />
              </Link>
            </div>
          )}
        </div>
      </header>

      {employee && (
        <section aria-labelledby="track-title" className="card card-pad mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="track-title" className="section-title">
              {d.myJourney}
            </h2>
            {employee.closure?.status !== "SCHEDULED" && (
              <Link href="/onboarding" className="btn btn-primary btn-sm">
                {employee.onboardingCompletedAt ? d.review : d.continue}
                <ArrowRight aria-hidden="true" size={16} className="rtl:-scale-x-100" />
              </Link>
            )}
          </div>
          <div className="mt-7">
            <Track label={d.myJourney} steps={track} stateText={dict.track} />
          </div>
        </section>
      )}

      {employee?.closure?.status === "SCHEDULED" && (
        <section aria-labelledby="departure-title" className="alert alert-warn mt-6 flex gap-4 px-6 py-5">
          <CalendarClock aria-hidden="true" size={24} className="mt-0.5 shrink-0" />
          <div>
            <h2 id="departure-title" className="text-lg font-semibold text-ink">
              {d.leavingTitle}
            </h2>
            <p className="mt-1 text-ink">
              {format(d.leavingText, {
                closeAt: employee.closure.closeAt.toISOString(),
                deleteAt: employee.closure.deleteAt.toISOString(),
              })}
            </p>
          </div>
        </section>
      )}

      {seesRequests && (
        <section aria-labelledby="requests-title" className="mt-10">
          <h2 id="requests-title" className="section-title">
            {d.byStatus}
          </h2>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {REQUEST_STATUSES.map((status) => (
              <div
                key={status}
                className="card group relative flex flex-col-reverse gap-2 p-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <dt className="flex items-center gap-2 text-[0.9375rem] text-muted">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${STAT_DOT[status]}`} />
                  {dict.status[status]}
                </dt>
                <dd className="text-4xl font-bold tabular-nums">
                  <Link href={`/demandes?statut=${status}`} className="rounded-sm after:absolute after:inset-0 after:rounded-[18px] group-hover:text-brand">
                    {countFor(status)}
                    <span className="sr-only"> : {format(d.seeStatus, { status })}</span>
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="notif-title" className="mt-10">
        <h2 id="notif-title" className="section-title flex items-center gap-2.5">
          <Bell aria-hidden="true" size={19} className="text-brand" />
          {d.notifications}
        </h2>
        {notifications.length === 0 ? (
          <p className="card card-pad mt-4 text-muted">{d.noNotifications}</p>
        ) : (
          <ul className="card mt-4 divide-y divide-line overflow-hidden">
            {notifications.map((n) => {
              const text = notificationText(n, i18n);
              return (
                <li key={n.id} className="grid gap-x-6 gap-y-1 px-5 py-4 transition-colors hover:bg-surface-2 sm:grid-cols-[1fr_auto] sm:px-6">
                  <div className="flex gap-3.5">
                    <span
                      aria-hidden="true"
                      className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${n.readAt ? "border-2 border-line" : "bg-signal ring-2 ring-signal/30"}`}
                    />
                    <div>
                      <p className="font-semibold">
                        {n.link && /^\/(demandes|departs|onboarding)/.test(n.link) ? (
                          <Link href={n.link} className="link">
                            {text.title}
                          </Link>
                        ) : (
                          text.title
                        )}
                        {!n.readAt && <span className="sr-only"> ({d.unread})</span>}
                      </p>
                      <p className="mt-0.5 text-muted">{text.body}</p>
                    </div>
                  </div>
                  <p className="ps-6 text-sm text-muted sm:ps-0 sm:text-end">
                    <time dateTime={n.createdAt.toISOString()}>{i18n.dateTime(n.createdAt)}</time>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {user.role === "ADMIN" && (
        <section aria-labelledby="demo-title" className="mt-12 rounded-[18px] border-2 border-dashed border-danger/50 bg-surface p-6 sm:p-7">
          <h2 id="demo-title" className="section-title flex items-center gap-2.5">
            <RotateCcw aria-hidden="true" size={19} className="text-danger" />
            {d.resetTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-muted">{d.resetText}</p>
          <form action={resetDemo} className="mt-4 space-y-4">
            {reset === "confirm" && (
              <p role="alert" className="font-semibold text-danger">
                {d.resetNeedConfirm}
              </p>
            )}
            <div className="flex items-center gap-2.5">
              <input type="checkbox" id="confirm" name="confirm" />
              <label htmlFor="confirm">{d.resetConfirm}</label>
            </div>
            <button type="submit" className="btn btn-danger">
              {d.resetSubmit}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

export default async function DashboardPage(props: PageProps<"/[lang]/dashboard">) {
  const { dict } = await getI18n();
  return (
    <Suspense fallback={<Loading label={dict.common.loading} />}>
      <DashboardPageContent {...props} />
    </Suspense>
  );
}
