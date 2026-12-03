import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { initDemoData } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion – Jour 1 – Dernier jour" };

/** Adresses des comptes de démonstration (le mot de passe n'est jamais affiché). */
const DEMO_ACCOUNTS = [
  ["Administrateur", "admin@demo.fr"],
  ["Ressources humaines", "rh@demo.fr"],
  ["Informatique", "it@demo.fr"],
  ["Manager", "manager@demo.fr"],
  ["Collaborateur en accueil", "yanis@demo.fr"],
  ["Collaborateur sur le départ", "paul@demo.fr"],
];

async function LoginPageContent({ searchParams }: PageProps<"/login">) {
  const { ferme } = await searchParams;

  // Déjà connecté avec un compte actif : directement à son espace.
  if (await getCurrentUser()) redirect("/dashboard");

  const empty = (await prisma.user.count()) === 0;

  return (
    <div className="page grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,28rem)_1fr] lg:gap-16">
      <div className="panel p-7 sm:p-9">
        <h1 className="text-3xl font-bold tracking-tight">Connexion</h1>
        <p className="mt-2 text-muted">Connectez-vous à votre espace avec votre adresse professionnelle.</p>

        {ferme && (
          <p role="alert" className="alert alert-warn mt-6">
            Votre session a été fermée : ce compte n&apos;est plus actif.
          </p>
        )}

        <div className="mt-7">
          {empty ? (
            <div>
              <p className="alert alert-warn">La base de données est vide.</p>
              <form action={initDemoData} className="mt-4">
                <button type="submit" className="btn btn-primary w-full">
                  Créer les comptes de démonstration
                </button>
              </form>
            </div>
          ) : (
            <LoginForm />
          )}
        </div>

        <p className="mt-6 text-sm text-muted">
          Nouveau dans l&apos;entreprise ? Utilisez le lien d&apos;activation transmis par les
          ressources humaines pour choisir votre mot de passe.
        </p>
      </div>

      <section aria-labelledby="demo-title" className="lg:pt-4">
        <h2 id="demo-title" className="section-title">
          Comptes de démonstration
        </h2>
        <p className="mt-2 max-w-xl text-muted">
          Un compte par rôle. Le mot de passe est communiqué au jury avec le dossier : il
          n&apos;apparaît ni sur le site ni dans le code source.
        </p>
        <table className="data-table mt-5 max-w-xl">
          <caption className="sr-only">Adresses des comptes de démonstration</caption>
          <thead>
            <tr>
              <th scope="col">Rôle</th>
              <th scope="col">Adresse e-mail</th>
            </tr>
          </thead>
          <tbody>
            {DEMO_ACCOUNTS.map(([role, email]) => (
              <tr key={email}>
                <th scope="row" className="font-medium">
                  {role}
                </th>
                <td>{email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<Loading label="Chargement…" />}>
      <LoginPageContent {...props} />
    </Suspense>
  );
}
