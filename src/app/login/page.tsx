import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { initDemoData, loginAs } from "@/app/actions/auth";
import { ROLE_INFO, ROLE_ORDER } from "@/lib/roles";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Connexion – Jour 1 – Dernier jour" };

async function LoginPageContent({ searchParams }: PageProps<"/login">) {
  const { erreur, ferme } = await searchParams;

  // Déjà connecté avec un compte actif : directement au tableau de bord.
  if (await getCurrentUser()) redirect("/dashboard");

  const users = await prisma.user.findMany({
    where: { status: { in: ["ACTIVE", "CLOSURE_SCHEDULED"] } },
    select: { id: true, name: true, role: true, jobTitle: true },
    orderBy: { name: "asc" },
  });
  const sorted = [...users].sort(
    (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role),
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold">Connexion</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Mode démonstration : choisissez un compte pour découvrir le parcours
        de chaque acteur. Aucun mot de passe n&apos;est demandé.
      </p>

      {ferme && (
        <p
          role="alert"
          className="mt-6 rounded-md border border-amber-600 bg-amber-50 px-4 py-3 text-amber-900"
        >
          Votre session a été fermée : ce compte n&apos;est plus actif.
        </p>
      )}

      {erreur && (
        <p
          role="alert"
          className="mt-6 rounded-md border border-red-700 bg-red-50 px-4 py-3 text-red-800"
        >
          Connexion impossible : ce compte n&apos;existe pas ou a été fermé.
        </p>
      )}

      {sorted.length === 0 ? (
        <section aria-labelledby="init-title" className="mt-10 rounded-lg border border-border p-6">
          <h2 id="init-title" className="text-xl font-semibold">
            Aucun compte pour l&apos;instant
          </h2>
          <p className="mt-2 text-muted">
            La base de données est vide. Créez les comptes de démonstration pour
            commencer.
          </p>
          <form action={initDemoData} className="mt-4">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"
            >
              Créer les données de démonstration
            </button>
          </form>
        </section>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((user) => (
            <li key={user.id} className="flex flex-col rounded-lg border border-border p-5">
              <p className="text-sm font-medium text-primary">{ROLE_INFO[user.role].label}</p>
              <h2 className="mt-1 text-lg font-semibold">{user.name}</h2>
              <p className="mt-2 flex-1 text-sm text-muted">
                {user.jobTitle ?? ROLE_INFO[user.role].description}
              </p>
              <form action={loginAs} className="mt-4">
                <input type="hidden" name="userId" value={user.id} />
                <button
                  type="submit"
                  className="w-full rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"
                >
                  Se connecter<span className="sr-only"> en tant que {user.name}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<Loading label="Chargement des comptes…" />}>
      <LoginPageContent {...props} />
    </Suspense>
  );
}
