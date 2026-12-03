import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PasswordForm } from "@/components/password-form";
import { changePassword } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ROLE_INFO } from "@/lib/roles";

export const metadata: Metadata = { title: "Mon compte – Jour 1 – Dernier jour" };

async function AccountContent() {
  const session = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    select: { name: true, email: true, role: true, jobTitle: true, department: true, manager: { select: { name: true } } },
  });

  return (
    <div className="page grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <h1 className="page-title">Mon compte</h1>
        <p className="lede">Les informations que l&apos;entreprise conserve sur vous.</p>
        <dl className="mt-8 divide-y divide-border border-y border-border">
          {[
            ["Nom", user.name],
            ["Identifiant", user.email],
            ["Espace", ROLE_INFO[user.role].label],
            ["Poste", user.jobTitle ?? "Non renseigné"],
            ["Service", user.department ?? "Non renseigné"],
            ["Manager", user.manager?.name ?? "Aucun"],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <section aria-labelledby="pwd-title" className="panel p-7 sm:p-9">
        <h2 id="pwd-title" className="section-title">
          Changer de mot de passe
        </h2>
        <div className="mt-6">
          <PasswordForm action={changePassword} askCurrent submitLabel="Changer de mot de passe" />
        </div>
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Loading label="Chargement de votre compte…" />}>
      <AccountContent />
    </Suspense>
  );
}
