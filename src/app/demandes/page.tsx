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
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Demandes de compte</h1>
        {user.role === "HR" && (
          <Link
            href="/demandes/nouvelle"
            className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"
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
                      : "border-border hover:bg-slate-100"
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
        <div className="relative mt-8 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Liste des demandes de compte{status ? `, statut : ${REQUEST_STATUS_INFO[status].label}` : ""}
            </caption>
            <thead>
              <tr className="border-b border-border text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">Collaborateur</th>
                <th scope="col" className="py-2 pr-4 font-medium">Poste</th>
                <th scope="col" className="py-2 pr-4 font-medium">Arrivée</th>
                <th scope="col" className="py-2 pr-4 font-medium">Demandée par</th>
                <th scope="col" className="py-2 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-border">
                  <th scope="row" className="py-3 pr-4 font-medium">
                    <Link href={`/demandes/${r.id}`} className="text-primary underline underline-offset-2">
                      {r.fullName}
                    </Link>
                  </th>
                  <td className="py-3 pr-4">{r.jobTitle}</td>
                  <td className="py-3 pr-4">
                    <time dateTime={r.startDate.toISOString()}>{dateFormat.format(r.startDate)}</time>
                  </td>
                  <td className="py-3 pr-4">{r.requester.name}</td>
                  <td className="py-3">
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
