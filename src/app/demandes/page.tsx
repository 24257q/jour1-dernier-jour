import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { StatusBadge, REQUEST_STATUS_INFO } from "@/components/status-badge";
import { LiveRefresh } from "@/components/live-refresh";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { requestVisibility } from "@/lib/requests";
import type { RequestStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Demandes de compte – Jour 1 – Dernier jour" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });

async function RequestsContent({ searchParams }: PageProps<"/demandes">) {
  const user = await requireUser();
  const { statut } = await searchParams;
  const status =
    typeof statut === "string" && statut in REQUEST_STATUS_INFO ? (statut as RequestStatus) : undefined;

  const requests = await prisma.accountRequest.findMany({
    where: { ...requestVisibility(user), ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { requester: { select: { name: true } } },
  });

  const filters: { value?: RequestStatus; label: string }[] = [
    { label: "Toutes" },
    ...(Object.keys(REQUEST_STATUS_INFO) as RequestStatus[]).map((value) => ({
      value,
      label: REQUEST_STATUS_INFO[value].label,
    })),
  ];

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">Demandes de compte</h1>
        {user.role === "HR" && (
          <Link
            href="/demandes/nouvelle"
            className="btn btn-primary"
          >
            Nouvelle demande
          </Link>
        )}
      </div>

      <div className="mt-2">
        <LiveRefresh />
      </div>

      <nav aria-label="Filtrer par statut" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const active = f.value === status;
            return (
              <li key={f.label}>
                <Link
                  href={f.value ? `/demandes?statut=${f.value}` : "/demandes"}
                  aria-current={active ? "page" : undefined}
                  className={`inline-block rounded-full border px-3 py-1 text-sm ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-[#6f8287] bg-surface hover:bg-primary-wash"
                  }`}
                >
                  {f.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {requests.length === 0 ? (
        <p className="mt-8 text-muted">Aucune demande pour le moment.</p>
      ) : (
        <div className="relative mt-6 overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="data-table">
            <caption className="sr-only">
              Liste des demandes de compte{status ? `, statut : ${REQUEST_STATUS_INFO[status].label}` : ""}
            </caption>
            <thead>
              <tr>
                <th scope="col">Collaborateur</th>
                <th scope="col">Poste</th>
                <th scope="col">Arrivée</th>
                <th scope="col">Demandée par</th>
                <th scope="col">Statut</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-border">
                  <th scope="row" className="font-medium">
                    <Link href={`/demandes/${r.id}`} className="link">
                      {r.fullName}
                    </Link>
                  </th>
                  <td>{r.jobTitle}</td>
                  <td>
                    <time dateTime={r.startDate.toISOString()}>{dateFormat.format(r.startDate)}</time>
                  </td>
                  <td>{r.requester.name}</td>
                  <td>
                    <StatusBadge status={r.status} />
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

export default function RequestsPage(props: PageProps<"/demandes">) {
  return (
    <Suspense fallback={<Loading label="Chargement des demandes…" />}>
      <RequestsContent {...props} />
    </Suspense>
  );
}
