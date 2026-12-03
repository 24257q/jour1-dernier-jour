import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { ROLE_INFO } from "@/lib/roles";
import { REQUEST_STATUS_INFO } from "@/components/status-badge";
import type { RequestStatus } from "@/generated/prisma/enums";
import { resetDemo } from "@/app/actions/auth";
import { Track, type TrackState } from "@/components/lifeline";

export const metadata: Metadata = { title: "Tableau de bord – Jour 1 – Dernier jour" };

const dayFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });

async function DashboardPageContent({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { refus, reset } = await searchParams;

  // Les rôles qui traitent les demandes voient un résumé par statut.
  const seesRequests = user.role === "HR" || user.role === "ADMIN" || user.role === "IT";
  const counts = seesRequests
    ? await prisma.accountRequest.groupBy({ by: ["status"], _count: true })
    : [];
  const countFor = (status: RequestStatus) =>
    counts.find((c) => c.status === status)?._count ?? 0;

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
  const track: { key: string; label: string; state: TrackState; detail?: string }[] = employee
    ? (() => {
        const closure = employee.closure;
        const onboarded = Boolean(employee.onboardingCompletedAt);
        const leaving = closure?.status === "SCHEDULED";
        return [
          { key: "valide", label: "Compte validé", state: "done" },
          { key: "active", label: "Compte activé", state: "done" },
          {
            key: "accueil",
            label: "Accueil",
            state: onboarded ? "done" : leaving ? "todo" : "current",
            detail: onboarded ? "Terminé" : `${employee.onboardingSteps.length} étape(s) sur 5`,
          },
          { key: "poste", label: "En poste", state: leaving ? "done" : onboarded ? "current" : "todo" },
          {
            key: "depart",
            label: "Départ",
            state: leaving ? "current" : "todo",
            detail: leaving && closure ? `Le ${dayFormat.format(closure.closeAt)}` : undefined,
          },
        ];
      })()
    : [];

  return (
    <div className="page">
      {refus && (
        <p role="alert" className="alert alert-warn mb-8">
          Cette page n&apos;appartient pas à votre espace : vous avez été ramené à votre tableau
          de bord.
        </p>
      )}

      <header className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-ink pb-6">
        <div>
          <p className="font-semibold text-primary">Espace {ROLE_INFO[user.role].label.toLowerCase()}</p>
          <h1 className="page-title mt-1">Bonjour {user.name.split(" ")[0]}</h1>
          <p className="mt-2 text-muted">{ROLE_INFO[user.role].description}</p>
        </div>
        {seesRequests && (
          <div className="flex flex-wrap gap-3">
            {user.role === "HR" && (
              <Link href="/demandes/nouvelle" className="btn btn-primary">
                Nouvelle demande
              </Link>
            )}
            <Link href="/demandes" className="btn btn-secondary">
              Toutes les demandes
            </Link>
          </div>
        )}
      </header>

      {employee && (
        <section aria-labelledby="track-title" className="mt-10">
          <h2 id="track-title" className="section-title">
            Mon parcours dans l&apos;entreprise
          </h2>
          <div className="panel mt-5 px-6 py-7">
            <Track label="Mon parcours" steps={track} />
          </div>
        </section>
      )}

      {employee?.closure?.status === "SCHEDULED" && (
        <section aria-labelledby="departure-title" className="alert alert-warn mt-6 px-6 py-5">
          <h2 id="departure-title" className="text-lg font-semibold text-ink">
            Votre départ est planifié
          </h2>
          <p className="mt-1 text-ink">
            Votre compte sera fermé le <strong>{dayFormat.format(employee.closure.closeAt)}</strong>.
            Pensez à sauvegarder vos documents personnels et à transmettre vos dossiers. Vos
            données seront supprimées définitivement le{" "}
            {dayFormat.format(employee.closure.deleteAt)}.
          </p>
        </section>
      )}

      {employee && employee.closure?.status !== "SCHEDULED" && (
        <p className="mt-6">
          <Link href="/onboarding" className="btn btn-primary">
            {employee.onboardingCompletedAt ? "Revoir mon parcours d'accueil" : "Continuer mon accueil"}
          </Link>
        </p>
      )}

      {seesRequests && (
        <section aria-labelledby="requests-title" className="mt-10">
          <h2 id="requests-title" className="section-title">
            Demandes de compte, par état
          </h2>
          <dl className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-5">
            {(Object.keys(REQUEST_STATUS_INFO) as RequestStatus[]).map((status, i) => (
              <div
                key={status}
                className={`relative flex flex-col-reverse gap-1 border-border p-5 hover:bg-[#f5f8f7] ${
                  i > 0 ? "sm:border-l" : ""
                } ${i % 2 === 1 ? "border-l sm:border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""}`}
              >
                <dt className="text-muted">{REQUEST_STATUS_INFO[status].label}</dt>
                <dd className="text-4xl font-bold tabular-nums tracking-tight">
                  <Link href={`/demandes?statut=${status}`} className="after:absolute after:inset-0 hover:underline">
                    {countFor(status)}
                    <span className="sr-only"> : voir les demandes « {REQUEST_STATUS_INFO[status].label} »</span>
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="notif-title" className="mt-12">
        <h2 id="notif-title" className="section-title">
          Dernières notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-4 text-muted">Rien de nouveau pour l&apos;instant.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border-soft rounded-xl border border-border bg-surface">
            {notifications.map((n) => (
              <li key={n.id} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[1fr_auto]">
                <div className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-signal ring-2 ring-ink"}`}
                  />
                  <div>
                    <p className="font-semibold">
                      {n.link && /^\/(demandes|departs|onboarding)/.test(n.link) ? (
                        <Link href={n.link} className="link">
                          {n.title}
                        </Link>
                      ) : (
                        n.title
                      )}
                      {!n.readAt && <span className="sr-only"> (non lue)</span>}
                    </p>
                    <p className="mt-0.5 text-muted">{n.body}</p>
                  </div>
                </div>
                <p className="pl-5 text-sm text-muted sm:pl-0 sm:text-right">
                  <time dateTime={n.createdAt.toISOString()}>{dateFormat.format(n.createdAt)}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {user.role === "ADMIN" && (
        <section aria-labelledby="demo-title" className="mt-12 rounded-xl border-2 border-dashed border-danger/60 p-6">
          <h2 id="demo-title" className="section-title">
            Réinitialiser la démonstration
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Recrée les comptes et les scénarios de démonstration (demandes, accueil, départs à
            chaque étape). Toutes les données actuelles seront remplacées.
          </p>
          <form action={resetDemo} className="mt-4 space-y-4">
            {reset === "confirm" && (
              <p role="alert" className="font-semibold text-danger">
                Cochez la case de confirmation pour réinitialiser.
              </p>
            )}
            <div className="flex items-center gap-2">
              <input type="checkbox" id="confirm" name="confirm" className="h-5 w-5" />
              <label htmlFor="confirm">Je confirme vouloir remplacer toutes les données</label>
            </div>
            <button type="submit" className="btn btn-danger">
              Réinitialiser la démo
            </button>
          </form>
        </section>
      )}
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
