import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bell, CalendarClock, CircleCheck, CircleX, Hand, Hourglass, Pause, Plus, Send } from "lucide-react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { notificationText } from "@/lib/notification-text";
import { REQUEST_STATUSES } from "@/components/status-badge";
import type { RequestStatus } from "@/generated/prisma/enums";
import { Track, type TrackState } from "@/components/lifeline";
import { getI18n } from "@/i18n/server";
import { Ez, EzOnly } from "@/components/easy";
import { requestVisibility } from "@/lib/requests";
import { HANDOFF_INCLUDE, handoffOf, loadTeams, type Handoff } from "@/lib/handoff-data";
import { DelayBadge } from "@/components/handoff";
import { Avatar } from "@/components/status-badge";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.dashboard };
}

/** Pastille de chaque état (le libellé reste écrit en toutes lettres). */
const STAT_TILE: Record<RequestStatus, { tone: string; Icon: typeof Send }> = {
  SUBMITTED: { tone: "tile-sand", Icon: Send },
  IN_REVIEW: { tone: "", Icon: Hourglass },
  PAUSED: { tone: "tile-warn", Icon: Pause },
  APPROVED: { tone: "tile-ok", Icon: CircleCheck },
  REJECTED: { tone: "tile-danger", Icon: CircleX },
};

async function DashboardPageContent({ searchParams }: PageProps<"/[lang]/dashboard">) {
  const [user, { refus }, i18n] = await Promise.all([requireUser(), searchParams, getI18n()]);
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

  // « Qui a la main ? » : les dossiers ouverts qui attendent quelqu'un.
  const now = new Date();
  const waiting: { id: string; name: string; h: Handoff }[] =
    user.role === "EMPLOYEE"
      ? []
      : await (async () => {
          const [open, teams] = await Promise.all([
            prisma.accountRequest.findMany({
              where: {
                ...requestVisibility(user),
                OR: [
                  { status: { in: ["SUBMITTED", "IN_REVIEW", "PAUSED"] } },
                  { status: "APPROVED", createdUser: { passwordHash: null, status: "ACTIVE" } },
                ],
              },
              include: HANDOFF_INCLUDE,
            }),
            loadTeams(),
          ]);
          return open
            .map((req) => ({ id: req.id, name: req.fullName, h: handoffOf(req, teams, user.id, now) }))
            .filter((x): x is { id: string; name: string; h: Handoff } => x.h !== null)
            .sort((a, b) => Number(b.h.overdue) - Number(a.h.overdue) || a.h.dueAt.getTime() - b.h.dueAt.getTime());
        })();
  const lateCount = waiting.filter((w) => w.h.overdue).length;
  const mineCount = waiting.filter((w) => w.h.mine).length;
  const ho = dict.handoff;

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
        <p role="alert" className="alert alert-warn mb-6">
          {d.refused}
        </p>
      )}

      <header>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{format(dict.nav.space, { role: dict.roles[user.role].space })}</p>
            <h1 className="page-title mt-0.5">{format(d.hello, { name: firstName })}</h1>
            <EzOnly className="lede" easy={i18n.ez(`roles.${user.role}.you`).easy} />
          </div>
          {seesRequests && (
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {user.role === "HR" && (
                <Link href="/demandes/nouvelle" className="btn btn-primary">
                  <Plus aria-hidden="true" size={16} />
                  {d.newRequest}
                </Link>
              )}
              <Link href="/demandes" className="btn btn-secondary">
                {d.allRequests}
                <ArrowRight aria-hidden="true" size={16} className="rtl:-scale-x-100" />
              </Link>
            </div>
          )}
        </div>
      </header>

      {seesRequests && (
        <section aria-labelledby="requests-title" className="mt-6">
          <h2 id="requests-title" className="sr-only">
            {d.byStatus}
          </h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {REQUEST_STATUSES.map((status) => {
              const { tone, Icon } = STAT_TILE[status];
              return (
                <div key={status} className="card card-hover group relative flex flex-col-reverse gap-3 p-4 sm:p-5">
                  <dt className="flex items-center justify-between gap-2 text-[0.8125rem] font-medium text-muted">
                    {dict.status[status]}
                  </dt>
                  <dd className="flex items-end justify-between gap-2">
                    <Link
                      href={`/demandes?statut=${status}`}
                      className="stat-num rounded-sm after:absolute after:inset-0 after:rounded-[18px] group-hover:text-brand"
                    >
                      {countFor(status)}
                      <span className="sr-only"> : {format(d.seeStatus, { status: dict.status[status] })}</span>
                    </Link>
                    <span aria-hidden="true" className={`tile ${tone}`}>
                      <Icon size={18} />
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}


      {employee && (
        <section aria-labelledby="track-title" className="card card-pad mt-4 sm:mt-6">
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
          <div className="mt-5 sm:mt-5">
            <Track label={d.myJourney} steps={track} stateText={dict.track} />
          </div>
        </section>
      )}

      {employee?.closure?.status === "SCHEDULED" && (
        <section aria-labelledby="departure-title" className="alert alert-warn mt-4 flex gap-3 px-4 py-4 sm:mt-6 sm:gap-4 sm:px-5 sm:py-4">
          <CalendarClock aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
          <div>
            <h2 id="departure-title" className="section-title text-ink">
              {d.leavingTitle}
            </h2>
            <p className="mt-1 text-ink">
              <Ez
                {...i18n.ez("dashboard.leavingText", {
                closeAt: employee.closure.closeAt.toISOString(),
                deleteAt: employee.closure.deleteAt.toISOString(),
                })}
              />
            </p>
          </div>
        </section>
      )}

      {user.role !== "EMPLOYEE" && (
        <section aria-labelledby="waiting-title" className="mt-6 sm:mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="waiting-title" className="section-title flex items-center gap-3">
              <span aria-hidden="true" className="tile tile-sm tile-warn"><Hand size={16} /></span>
              {ho.waitingTitle}
            </h2>
            {waiting.length > 0 && (
              <p className="text-sm font-medium text-muted">
                {format(ho.stats, { open: waiting.length, late: lateCount, mine: mineCount })}
              </p>
            )}
          </div>
          {waiting.length === 0 ? (
            <p className="card card-pad mt-3 text-muted sm:mt-3">{ho.noneWaiting}</p>
          ) : (
            <ul aria-label={ho.waitingCaption} className="card mt-3 divide-y divide-line overflow-hidden sm:mt-3">
              {waiting.map(({ id, name, h }) => (
                <li
                  key={id}
                  className={`relative grid grid-cols-1 gap-x-6 gap-y-1.5 px-4 py-3 transition-colors hover:bg-surface-2 border-s-2 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_11rem] sm:items-center sm:px-5 sm:py-3 ${
                    h.overdue ? "border-s-danger" : "border-s-transparent"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={name} />
                    <div className="min-w-0">
                      <Link href={`/demandes/${id}`} className="link block truncate font-semibold after:absolute after:inset-0">
                        {name}
                      </Link>
                      <p className="truncate text-sm text-muted">{ho.stages[h.stage]}</p>
                    </div>
                  </div>
                  <p className="min-w-0 text-sm">
                    <span className="sr-only">{ho.column} : </span>
                    <span className="font-medium">{h.people.map((p) => p.name).join(", ") || dict.roles[h.role].label}</span>
                    {h.mine && <span className="badge badge-warn ms-2">{ho.you}</span>}
                    <span className="block text-muted">{format(ho.since, { duration: i18n.duration(now.getTime() - h.since.getTime()) })}</span>
                  </p>
                  <div className="sm:justify-self-end">
                    <DelayBadge h={h} i18n={i18n} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="notif-title" className="mt-6 sm:mt-6">
        <h2 id="notif-title" className="section-title flex items-center gap-3">
          <span aria-hidden="true" className="tile tile-sm tile-violet"><Bell size={16} /></span>
          {d.notifications}
        </h2>
        {notifications.length === 0 ? (
          <p className="card card-pad mt-4 text-muted">{d.noNotifications}</p>
        ) : (
          <ul className="card mt-3 divide-y divide-line overflow-hidden sm:mt-3">
            {notifications.map((n) => {
              const text = notificationText(n, i18n);
              const linked = Boolean(n.link && /^\/(demandes|departs|onboarding)/.test(n.link));
              return (
                <li key={n.id} className="relative grid gap-x-6 gap-y-0.5 px-4 py-3 transition-colors hover:bg-surface-2 sm:grid-cols-[1fr_auto] sm:px-5 sm:py-3">
                  <div className="flex gap-3.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "border-2 border-line" : "bg-brand ring-2 ring-brand/25"}`}
                    />
                    <div>
                      <p className="font-semibold">
                        {linked ? (
                          <Link href={n.link!} className="link after:absolute after:inset-0">
                            {text.title}
                          </Link>
                        ) : (
                          text.title
                        )}
                        {!n.readAt && <span className="sr-only"> ({d.unread})</span>}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-muted sm:line-clamp-none">
                        <Ez text={text.body} easy={text.easyBody} />
                      </p>
                    </div>
                  </div>
                  <p className="ps-6 text-xs text-muted sm:ps-0 sm:text-end sm:text-sm">
                    <time dateTime={n.createdAt.toISOString()}>{i18n.dateTime(n.createdAt)}</time>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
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
