import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, CalendarPlus, Eraser, Lock, Timer } from "lucide-react";
import { Loading } from "@/components/loading";
import { Avatar, Badge } from "@/components/status-badge";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { cancelDeparture } from "@/app/actions/lifecycle";
import type { ClosureStatus } from "@/generated/prisma/enums";
import { getI18n } from "@/i18n/server";
import type { Translator } from "@/i18n/translate";
import { DepartureForm } from "./departure-form";
import { RunPanel } from "./run-panel";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.departures };
}

const DAY = 24 * 60 * 60 * 1000;

const TONE: Record<ClosureStatus, string> = {
  SCHEDULED: "badge-info",
  CLOSED: "badge-warn",
  DELETED: "badge-neutral",
  CANCELLED: "badge-neutral",
};

/** Prochaine échéance, en clair. */
function nextStep(c: { status: ClosureStatus; closeAt: Date; deleteAt: Date }, now: Date, i18n: Translator) {
  const t = i18n.dict.departures;
  const days = (d: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / DAY));
  const when = (n: number) => (n === 0 ? t.today : n === 1 ? t.tomorrow : i18n.format(t.inDays, { n }));
  if (c.status === "SCHEDULED") return i18n.format(t.nextClose, { when: when(days(c.closeAt)) });
  if (c.status === "CLOSED") return i18n.format(t.nextDelete, { when: when(days(c.deleteAt)) });
  return t.nextNone;
}

async function DeparturesContent() {
  const [user, i18n] = await Promise.all([requireUser(["HR", "ADMIN", "IT", "MANAGER"]), getI18n()]);
  const { dict, format } = i18n;
  const t = dict.departures;
  const canManage = user.role === "HR" || user.role === "ADMIN";
  const now = new Date();

  const [closures, employees] = await Promise.all([
    prisma.closure.findMany({
      where: user.role === "MANAGER" ? { user: { managerId: user.id } } : {},
      orderBy: [{ status: "asc" }, { closeAt: "asc" }],
      include: { user: { select: { name: true } }, scheduledBy: { select: { name: true } } },
    }),
    canManage
      ? prisma.user.findMany({
          where: {
            role: "EMPLOYEE",
            status: "ACTIVE",
            OR: [{ closure: null }, { closure: { status: "CANCELLED" } }],
          },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <>
      <section aria-labelledby="list-title" className="mt-5 sm:mt-6">
        <h2 id="list-title" className="sr-only">
          {t.list}
        </h2>
        <ul className="mb-5 grid grid-cols-3 gap-3 lg:gap-4">
          {([
            ["SCHEDULED", CalendarClock, "tile"],
            ["CLOSED", Lock, "tile tile-warn"],
            ["DELETED", Eraser, "tile tile-sand"],
          ] as const).map(([status, Icon, tone]) => (
            <li key={status} className="card flex flex-col-reverse gap-3 p-4 sm:p-5">
              <span className="text-[0.8125rem] font-medium text-muted">{dict.closure[status]}</span>
              <span className="flex items-end justify-between gap-2">
                <span className="stat-num">{closures.filter((c) => c.status === status).length}</span>
                <span aria-hidden="true" className={`${tone} max-sm:hidden`}>
                  <Icon size={18} />
                </span>
              </span>
            </li>
          ))}
        </ul>
        {closures.length === 0 ? (
          <p className="card card-pad text-muted">{t.empty}</p>
        ) : (
          <>
          <ul className="card m-list sm:hidden">
            {closures.map((c) => (
              <li key={c.id} className="flex-wrap">
                <Avatar name={c.user.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.user.name}</p>
                  <p className="text-sm text-muted">
                    {t.close} : <time dateTime={c.closeAt.toISOString()}>{i18n.short(c.closeAt)}</time> · {nextStep(c, now, i18n)}
                  </p>
                </div>
                <Badge tone={TONE[c.status]}>{dict.closure[c.status]}</Badge>
                {canManage && c.status === "SCHEDULED" && (
                  <form action={cancelDeparture} className="w-full ps-11">
                    <input type="hidden" name="closureId" value={c.id} />
                    <button type="submit" className="btn btn-secondary btn-sm">
                      {t.cancel}
                      <span className="sr-only"> {format(t.cancelOf, { name: c.user.name })}</span>
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          <div className="card hidden overflow-x-auto sm:block">
            <table className="data-table">
              <caption className="sr-only">{t.caption}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.person}</th>
                  <th scope="col">{t.close}</th>
                  <th scope="col" className="hidden lg:table-cell">{t.retention}</th>
                  <th scope="col" className="hidden lg:table-cell">{t.delete}</th>
                  <th scope="col">{t.state}</th>
                  <th scope="col">{t.next}</th>
                  {canManage && (
                    <th scope="col">
                      <span className="sr-only">{t.actions}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {closures.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="font-medium">
                      <span className="flex items-center gap-3">
                        <Avatar name={c.user.name} />
                        <span>
                          {c.user.name}
                          {c.reason && <span className="block text-sm font-normal text-muted">{c.reason}</span>}
                        </span>
                      </span>
                    </th>
                    <td className="whitespace-nowrap">
                      <time dateTime={c.closeAt.toISOString()}>{i18n.short(c.closeAt)}</time>
                    </td>
                    <td className="hidden lg:table-cell">{dict.retention[c.retention].label}</td>
                    <td className="hidden whitespace-nowrap lg:table-cell">
                      <time dateTime={c.deleteAt.toISOString()}>{i18n.short(c.deleteAt)}</time>
                    </td>
                    <td>
                      <Badge tone={TONE[c.status]}>{dict.closure[c.status]}</Badge>
                    </td>
                    <td className="text-muted">{nextStep(c, now, i18n)}</td>
                    {canManage && (
                      <td>
                        {c.status === "SCHEDULED" && (
                          <form action={cancelDeparture}>
                            <input type="hidden" name="closureId" value={c.id} />
                            <button type="submit" className="btn btn-secondary btn-sm">
                              {t.cancel}
                              <span className="sr-only"> {format(t.cancelOf, { name: c.user.name })}</span>
                            </button>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <div className="mt-5 grid grid-cols-1 items-start gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {canManage && (
          <section aria-labelledby="new-title" className="card card-pad">
            <h2 id="new-title" className="section-title flex items-center gap-3">
              <span aria-hidden="true" className="tile tile-sm"><CalendarPlus size={16} /></span>
              {t.planTitle}
            </h2>
            <div className="mt-5">
              <DepartureForm employees={employees} today={now.toISOString().slice(0, 10)} />
            </div>
          </section>
        )}

        {user.role === "ADMIN" && (
          <section aria-labelledby="run-title" className="card card-pad">
            <h2 id="run-title" className="section-title flex items-center gap-3">
              <span aria-hidden="true" className="tile tile-sm tile-violet"><Timer size={16} /></span>
              {t.runTitle}
            </h2>
            <div className="mt-5">
              <RunPanel />
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default async function DeparturesPage() {
  const { dict } = await getI18n();
  return (
    <div className="page">
      <h1 className="page-title">{dict.departures.title}</h1>
      <Suspense fallback={<Loading label={dict.common.loading} />}>
        <DeparturesContent />
      </Suspense>
    </div>
  );
}
