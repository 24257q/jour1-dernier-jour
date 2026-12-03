import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { ROLE_INFO } from "@/lib/roles";
import { REQUEST_STATUS_INFO } from "@/components/status-badge";
import type { RequestStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Tableau de bord – Jour 1 – Dernier jour" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });

async function DashboardPageContent({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { refus } = await searchParams;

  // Les rôles qui traitent les demandes voient un résumé par statut.
  const seesRequests = user.role === "HR" || user.role === "ADMIN" || user.role === "IT";
  const counts = seesRequests
    ? await prisma.accountRequest.groupBy({ by: ["status"], _count: true })
    : [];
  const countFor = (status: RequestStatus) =>
    counts.find((c) => c.status === status)?._count ?? 0;

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      {refus && (
        <p
          role="alert"
          className="mb-6 rounded-md border border-amber-600 bg-amber-50 px-4 py-3 text-amber-900"
        >
          Vous n&apos;avez pas accès à cette page avec votre rôle.
        </p>
      )}

      <p className="text-sm font-medium text-primary">{ROLE_INFO[user.role].label}</p>
      <h1 className="mt-1 text-3xl font-bold">Bonjour {user.name}</h1>
      <p className="mt-2 text-muted">{ROLE_INFO[user.role].description}</p>

      {seesRequests && (
        <section aria-labelledby="requests-title" className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="requests-title" className="text-xl font-semibold">
              Demandes de compte
            </h2>
            <div className="flex gap-3">
              {user.role === "HR" && (
                <Link
                  href="/demandes/nouvelle"
                  className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Nouvelle demande
                </Link>
              )}
              <Link
                href="/demandes"
                className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-slate-100"
              >
                Voir toutes les demandes
              </Link>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {(Object.keys(REQUEST_STATUS_INFO) as RequestStatus[]).map((status) => (
              <div key={status} className="rounded-lg border border-border p-4">
                <dt className="text-sm text-muted">{REQUEST_STATUS_INFO[status].label}</dt>
                <dd className="mt-1 text-2xl font-bold">
                  <Link href={`/demandes?statut=${status}`} className="hover:underline">
                    {countFor(status)}
                    <span className="sr-only"> : voir les demandes « {REQUEST_STATUS_INFO[status].label} »</span>
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="notif-title" className="mt-10">
        <h2 id="notif-title" className="text-xl font-semibold">
          Dernières notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-4 text-muted">Aucune notification.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {notifications.map((n) => (
              <li key={n.id} className="rounded-lg border border-border p-4">
                <p className="font-medium">
                  {n.link?.startsWith("/demandes") ? (
                    <Link href={n.link} className="text-primary underline underline-offset-2">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                  {!n.readAt && <span className="ml-2 text-sm text-primary">(non lue)</span>}
                </p>
                <p className="mt-1 text-muted">{n.body}</p>
                <p className="mt-2 text-sm text-muted">
                  <time dateTime={n.createdAt.toISOString()}>{dateFormat.format(n.createdAt)}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<Loading label="Chargement du tableau de bord…" />}>
      <DashboardPageContent {...props} />
    </Suspense>
  );
}
