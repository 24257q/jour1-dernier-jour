import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { ActivationLink } from "@/components/activation-link";
import { issueActivationLink } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ROLE_INFO, ROLE_ORDER } from "@/lib/roles";
import type { AccountStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Comptes – Jour 1 – Dernier jour" };

const STATUS: Record<AccountStatus | "PENDING", { label: string; className: string }> = {
  PENDING: { label: "Activation en attente", className: "bg-warn-wash text-warn-ink border-[#c99a1c]" },
  ACTIVE: { label: "Actif", className: "bg-primary-wash text-primary-deep border-primary" },
  CLOSURE_SCHEDULED: { label: "Départ planifié", className: "bg-warn-wash text-warn-ink border-[#c99a1c]" },
  CLOSED: { label: "Fermé", className: "bg-[#eef0f1] text-[#3c4a4e] border-[#8a979b]" },
  DELETED: { label: "Données supprimées", className: "bg-[#eef0f1] text-[#3c4a4e] border-[#8a979b]" },
};

async function AccountsContent() {
  await requireUser(["ADMIN"]);
  const now = new Date();
  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      passwordHash: true,
      activationToken: true,
      activationExpires: true,
    },
  });
  users.sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));

  return (
    <div className="relative mt-8 overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="data-table">
        <caption className="sr-only">Tous les comptes, avec leur espace et leur état</caption>
        <thead>
          <tr>
            <th scope="col">Personne</th>
            <th scope="col">Espace</th>
            <th scope="col">État</th>
            <th scope="col">Accès</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const pending = !u.passwordHash && u.status === "ACTIVE";
            const status = STATUS[pending ? "PENDING" : u.status];
            const live = u.status === "ACTIVE" || u.status === "CLOSURE_SCHEDULED";
            const linkValid = u.activationToken && u.activationExpires && u.activationExpires > now;
            return (
              <tr key={u.id}>
                <th scope="row" className="font-medium">
                  {u.name}
                  <span className="block text-sm font-normal text-muted">{u.email}</span>
                </th>
                <td>{ROLE_INFO[u.role].label}</td>
                <td>
                  <span className={`badge ${status.className}`}>{status.label}</span>
                </td>
                <td className="min-w-[22rem]">
                  {!live ? (
                    <span className="text-muted">Aucun accès</span>
                  ) : linkValid ? (
                    <ActivationLink token={u.activationToken!} name={u.name} />
                  ) : (
                    <form action={issueActivationLink}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button type="submit" className="btn btn-secondary btn-sm">
                        {u.passwordHash ? "Réinitialiser le mot de passe" : "Nouveau lien d'activation"}
                        <span className="sr-only"> de {u.name}</span>
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AccountsPage() {
  return (
    <div className="page">
      <h1 className="page-title">Comptes</h1>
      <p className="lede">
        Chaque personne se connecte avec son propre mot de passe, que personne d&apos;autre ne
        connaît, pas même l&apos;administrateur. En cas d&apos;oubli, créez un lien personnel
        valable 7 jours et transmettez-le à la personne.
      </p>
      <Suspense fallback={<Loading label="Chargement des comptes…" />}>
        <AccountsContent />
      </Suspense>
    </div>
  );
}
