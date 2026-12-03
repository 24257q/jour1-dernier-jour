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
  SCHEDULED: { label: "Planifié", className: "bg-blue-50 text-blue-800 border-blue-400" },
  CLOSED: { label: "Compte fermé", className: "bg-amber-50 text-amber-900 border-amber-500" },
  DELETED: { label: "Données supprimées", className: "bg-slate-100 text-slate-800 border-slate-400" },
  CANCELLED: { label: "Annulé", className: "bg-slate-100 text-slate-800 border-slate-400" },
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
        <h2 id="list-title" className="text-xl font-semibold">
          Suivi des départs
        </h2>
        {closures.length === 0 ? (
          <p className="mt-4 text-muted">Aucun départ.</p>
        ) : (
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Départs planifiés, en cours et terminés</caption>
              <thead>
                <tr className="border-b border-border text-sm text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Collaborateur</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Fermeture</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Conservation</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Suppression</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Statut</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Prochaine étape</th>
                  {canManage && <th scope="col" className="py-2 font-medium"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {closures.map((c) => (
                  <tr key={c.id} className="border-b border-border align-top">
                    <th scope="row" className="py-3 pr-4 font-medium">
                      {c.user.name}
                      {c.reason && <span className="block text-sm font-normal text-muted">{c.reason}</span>}
                    </th>
                    <td className="py-3 pr-4">
                      <time dateTime={c.closeAt.toISOString()}>{dateFormat.format(c.closeAt)}</time>
                    </td>
                    <td className="py-3 pr-4">{RETENTION_LABELS[c.retention].label}</td>
                    <td className="py-3 pr-4">
                      <time dateTime={c.deleteAt.toISOString()}>{dateFormat.format(c.deleteAt)}</time>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${CLOSURE_STATUS[c.status].className}`}>
                        {CLOSURE_STATUS[c.status].label}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{nextStep(c, now)}</td>
                    {canManage && (
                      <td className="py-3">
                        {c.status === "SCHEDULED" && (
                          <form action={cancelDeparture}>
                            <input type="hidden" name="closureId" value={c.id} />
                            <button
                              type="submit"
                              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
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
        <section aria-labelledby="new-title" className="mt-10 rounded-lg border border-border p-6">
          <h2 id="new-title" className="text-xl font-semibold">
            Planifier un départ
          </h2>
          <div className="mt-4">
            <DepartureForm employees={employees} today={now.toISOString().slice(0, 10)} />
          </div>
        </section>
      )}

      {user.role === "ADMIN" && (
        <section aria-labelledby="run-title" className="mt-10 rounded-lg border border-border p-6">
          <h2 id="run-title" className="text-xl font-semibold">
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
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold">Départs</h1>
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
