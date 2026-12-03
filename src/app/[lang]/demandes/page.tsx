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

  const requests = await prisma.accountRequest.findMany({
    where: { ...requestVisibility(user), ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { requester: { select: { name: true } } },
  });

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
            <Plus aria-hidden="true" size={18} />
            {r.new}
          </Link>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label={r.filter}>
          <ul className="flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
            {filters.map((f) => {
              const active = f.value === status;
              return (
                <li key={f.label}>
                  <Link
                    href={f.value ? `/demandes?statut=${f.value}` : "/demandes"}
                    aria-current={active ? "page" : undefined}
                    className={`inline-block rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      active ? "bg-ink text-white" : "text-muted hover:bg-mist hover:text-ink"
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
        <div className="card mt-6 overflow-x-auto">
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
                <th scope="col">{r.by}</th>
                <th scope="col">{r.state}</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id} className="clickable-row">
                  <th scope="row" className="font-medium">
                    <span className="flex items-center gap-3">
                      <Avatar name={req.fullName} />
                      <Link href={`/demandes/${req.id}`} className="link after:absolute after:inset-0">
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
                  <td>{req.requester.name}</td>
                  <td>
                    <Badge tone={STATUS_TONE[req.status]}>{dict.status[req.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
