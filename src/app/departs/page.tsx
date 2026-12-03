import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { RETENTION_LABELS } from "@/lib/lifecycle";
import { cancelDeparture } from "@/app/actions/lifecycle";
import type { ClosureStatus } from "@/generated/prisma/enums";
import { DepartureForm } from "./departure-form";
import { RunPanel } from "./run-panel";

export const metadata: Metadata = { title: "Départs – Jour 1 – Dernier jour" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });
const DAY = 24 * 60 * 60 * 1000;

const CLOSURE_STATUS: Record<ClosureStatus, { label: string; className: string }> = {
  SCHEDULED: { label: "Planifié", className: "bg-[#e3eef8] text-[#1b4a73] border-[#5d8fbb]" },
  CLOSED: { label: "Compte fermé", className: "bg-warn-wash text-warn-ink border-[#c99a1c]" },
  DELETED: { label: "Données supprimées", className: "bg-[#eef0f1] text-[#33434a] border-[#8a979b]" },
  CANCELLED: { label: "Annulé", className: "bg-[#eef0f1] text-[#33434a] border-[#8a979b]" },
};

/** Prochaine échéance, en clair. */
function nextStep(c: { status: ClosureStatus; closeAt: Date; deleteAt: Date }, now: Date) {
  const days = (d: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / DAY));
  const inDays = (n: number) => (n === 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`);
  if (c.status === "SCHEDULED") return `Fermeture ${inDays(days(c.closeAt))}`;
  if (c.status === "CLOSED") return `Suppression des données ${inDays(days(c.deleteAt))}`;
  return "Aucune";
}

async function DeparturesContent() {
  const user = await requireUser(["HR", "ADMIN", "IT", "MANAGER"]);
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
      <section aria-labelledby="list-title" className="mt-8">
        <h2 id="list-title" className="section-title">
          Suivi des départs
        </h2>
        {closures.length === 0 ? (
          <p className="mt-4 text-muted">Aucun départ.</p>
        ) : (
          <div className="relative mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="data-table">
              <caption className="sr-only">Départs planifiés, en cours et terminés</caption>
              <thead>
                <tr>
                  <th scope="col">Collaborateur</th>
                  <th scope="col">Fermeture</th>
                  <th scope="col">Conservation</th>
                  <th scope="col">Suppression</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Prochaine étape</th>
                  {canManage && <th scope="col"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {closures.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="font-medium">
                      {c.user.name}
                      {c.reason && <span className="block text-sm font-normal text-muted">{c.reason}</span>}
                    </th>
                    <td className="whitespace-nowrap">
                      <time dateTime={c.closeAt.toISOString()}>{dateFormat.format(c.closeAt)}</time>
                    </td>
                    <td>{RETENTION_LABELS[c.retention].label}</td>
                    <td className="whitespace-nowrap">
                      <time dateTime={c.deleteAt.toISOString()}>{dateFormat.format(c.deleteAt)}</time>
                    </td>
                    <td>
                      <span className={`badge ${CLOSURE_STATUS[c.status].className}`}>
                        {CLOSURE_STATUS[c.status].label}
                      </span>
                    </td>
                    <td>{nextStep(c, now)}</td>
                    {canManage && (
                      <td>
                        {c.status === "SCHEDULED" && (
                          <form action={cancelDeparture}>
                            <input type="hidden" name="closureId" value={c.id} />
                            <button
                              type="submit"
                              className="btn btn-secondary btn-sm"
                            >
                              Annuler<span className="sr-only"> le départ de {c.user.name}</span>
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
        )}
      </section>

      {canManage && (
        <section aria-labelledby="new-title" className="mt-10 panel">
          <h2 id="new-title" className="section-title">
            Planifier un départ
          </h2>
          <div className="mt-4">
            <DepartureForm employees={employees} today={now.toISOString().slice(0, 10)} />
          </div>
        </section>
      )}

      {user.role === "ADMIN" && (
        <section aria-labelledby="run-title" className="mt-10 panel">
          <h2 id="run-title" className="section-title">
            Échéances automatiques
          </h2>
          <p className="mt-2 text-muted">
            Chaque jour, une tâche planifiée envoie les rappels, ferme les comptes arrivés à
            échéance et supprime les données dont la conservation est terminée. Vous pouvez
            la lancer maintenant.
          </p>
          <div className="mt-4">
            <RunPanel />
          </div>
        </section>
      )}
    </>
  );
}

export default function DeparturesPage() {
  return (
    <div className="page">
      <h1 className="page-title">Départs</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Fermeture planifiée, conservation limitée, rappels avant chaque échéance puis
        suppression définitive : aucune étape n&apos;est oubliée.
      </p>
      <Suspense fallback={<Loading label="Chargement des départs…" />}>
        <DeparturesContent />
      </Suspense>
    </div>
  );
}
