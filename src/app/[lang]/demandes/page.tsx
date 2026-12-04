import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inbox, Plus } from "lucide-react";
import { Loading } from "@/components/loading";
import { Avatar, Badge, REQUEST_STATUSES, STATUS_TONE } from "@/components/status-badge";
import { LiveRefresh } from "@/components/live-refresh";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { requestVisibility } from "@/lib/requests";
import { HANDOFF_INCLUDE, handoffOf, loadTeams } from "@/lib/handoff-data";
import { DelayBadge, HandoffInline } from "@/components/handoff";
import { getI18n } from "@/i18n/server";
import type { RequestStatus } from "@/generated/prisma/enums";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.requests };
}

async function RequestsContent({ searchParams }: PageProps<"/[lang]/demandes">) {
  const [user, { statut }, i18n] = await Promise.all([requireUser(), searchParams, getI18n()]);
  const { dict } = i18n;
  const r = dict.requests;
  const status =
    typeof statut === "string" && (REQUEST_STATUSES as string[]).includes(statut) ? (statut as RequestStatus) : undefined;

  const [requests, teams] = await Promise.all([
    prisma.accountRequest.findMany({
      where: { ...requestVisibility(user), ...(status ? { status } : {}) },
      orderBy: { updatedAt: "desc" },
      include: HANDOFF_INCLUDE,
    }),
    loadTeams(),
  ]);
  const now = new Date();
  const handoffs = new Map(requests.map((req) => [req.id, handoffOf(req, teams, user.id, now)]));

  const filters: { value?: RequestStatus; label: string }[] = [
    { label: r.all },
    ...REQUEST_STATUSES.map((value) => ({ value, label: dict.status[value] })),
  ];

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{r.title}</h1>
          <p className="lede">{r.lede}</p>
        </div>
        {user.role === "HR" && (
          <Link href="/demandes/nouvelle" className="btn btn-primary">
            <Plus aria-hidden="true" size={16} />
            {r.new}
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 sm:mt-6 sm:gap-4">
        <nav aria-label={r.filter} className="-mx-1 max-w-full overflow-x-auto px-1 pb-1">
          <ul className="flex w-max gap-0.5 rounded-lg border border-line bg-mist p-0.5">
            {filters.map((f) => {
              const active = f.value === status;
              return (
                <li key={f.label}>
                  <Link
                    href={f.value ? `/demandes?statut=${f.value}` : "/demandes"}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-8 items-center whitespace-nowrap rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors sm:px-3 ${
                      active ? "bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--line)]" : "text-muted hover:text-ink"
                    }`}
                  >
                    {f.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <LiveRefresh />
      </div>

      {requests.length === 0 ? (
        <div className="card mt-6 grid place-items-center px-6 py-16 text-center">
          <Inbox aria-hidden="true" size={36} className="text-line-strong" />
          <p className="mt-3 text-muted">{status ? r.emptyFiltered : r.empty}</p>
        </div>
      ) : (
        <>
        {/* Téléphone : liste compacte, toute la ligne ouvre la demande. */}
        <ul className="card m-list mt-4 sm:hidden">
          {requests.map((req) => (
            <li key={req.id}>
              <Avatar name={req.fullName} />
              <div className="min-w-0 flex-1">
                <Link href={`/demandes/${req.id}`} className="stretched block truncate font-semibold">
                  {req.fullName}
                </Link>
                <p className="truncate text-sm text-muted">
                  {req.jobTitle} · <time dateTime={req.startDate.toISOString()}>{i18n.short(req.startDate)}</time>
                </p>
                {(() => {
                  const h = handoffs.get(req.id);
                  if (!h) return null;
                  return (
                    <p className={`truncate text-sm ${h.overdue ? "font-medium text-danger" : "text-muted"}`}>
                      {dict.handoff.column} : {h.people.map((p) => p.name).join(", ") || dict.roles[h.role].label}
                      {h.overdue && ` · ${i18n.format(dict.handoff.late, { duration: i18n.duration(h.lateDays * 86_400_000) })}`}
                    </p>
                  );
                })()}
              </div>
              <Badge tone={STATUS_TONE[req.status]}>{dict.status[req.status]}</Badge>
            </li>
          ))}
        </ul>
        <div className="card mt-6 hidden overflow-x-auto sm:block">
          <table className="data-table">
            <caption className="sr-only">
              {r.caption}
              {status ? ` : ${dict.status[status]}` : ""}
            </caption>
            <thead>
              <tr>
                <th scope="col">{r.person}</th>
                <th scope="col">{r.job}</th>
                <th scope="col">{r.start}</th>
                <th scope="col" className="hidden xl:table-cell">{r.by}</th>
                <th scope="col">{r.state}</th>
                <th scope="col">{dict.handoff.column}</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id} className="clickable-row">
                  <th scope="row" className="font-medium">
                    <span className="flex items-center gap-3">
                      <Avatar name={req.fullName} />
                      <Link href={`/demandes/${req.id}`} className="whitespace-nowrap font-semibold text-ink underline-offset-4 after:absolute after:inset-0 hover:text-brand hover:underline">
                        {req.fullName}
                      </Link>
                    </span>
                  </th>
                  <td>
                    {req.jobTitle}
                    <span className="block text-sm text-muted">{req.department}</span>
                  </td>
                  <td className="whitespace-nowrap">
                    <time dateTime={req.startDate.toISOString()}>{i18n.short(req.startDate)}</time>
                  </td>
                  <td className="hidden xl:table-cell">{req.requester.name}</td>
                  <td>
                    <Badge tone={STATUS_TONE[req.status]}>{dict.status[req.status]}</Badge>
                  </td>
                  <td>
                    {(() => {
                      const h = handoffs.get(req.id);
                      return h ? (
                        <span className="flex flex-col items-start gap-1.5">
                          <HandoffInline h={h} i18n={i18n} now={now} />
                          {h.overdue && <DelayBadge h={h} i18n={i18n} />}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

export default async function RequestsPage(props: PageProps<"/[lang]/demandes">) {
  const { dict } = await getI18n();
  return (
    <Suspense fallback={<Loading label={dict.common.loading} />}>
      <RequestsContent {...props} />
    </Suspense>
  );
}
