import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PasswordForm } from "@/components/password-form";
import { activateAccount } from "@/app/actions/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Activer mon compte – Jour 1 – Dernier jour",
  referrer: "no-referrer", // le jeton de l'URL ne part jamais vers un autre site
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

async function ActivationContent({ params }: PageProps<"/activation/[token]">) {
  const { token } = await params;
  const user = await prisma.user.findUnique({
    where: { activationToken: token },
    select: {
      name: true,
      email: true,
      jobTitle: true,
      department: true,
      status: true,
      activationExpires: true,
      manager: { select: { name: true } },
    },
  });
  const valid =
    user &&
    user.activationExpires &&
    user.activationExpires > new Date() &&
    (user.status === "ACTIVE" || user.status === "CLOSURE_SCHEDULED");

  if (!valid) {
    return (
      <div className="page-narrow">
        <div className="panel p-8">
          <h1 className="text-3xl font-bold tracking-tight">Ce lien n&apos;est plus valable</h1>
          <p className="mt-3 text-muted">
            Il a déjà servi ou il a expiré. Demandez un nouveau lien d&apos;activation aux
            ressources humaines ou à l&apos;administrateur.
          </p>
          <p className="mt-6">
            <Link href="/login" className="link">
              Aller à la connexion
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
      <div className="lg:pt-6">
        <p className="font-semibold text-primary">Activation du compte</p>
        <h1 className="page-title mt-2">Bienvenue, {user.name}.</h1>
        <p className="lede">
          Votre compte a été validé. Choisissez votre mot de passe : il ne sera connu que de
          vous. Ensuite, votre parcours d&apos;accueil vous guide pas à pas.
        </p>
        <dl className="mt-8 max-w-lg divide-y divide-border border-y border-border">
          {[
            ["Identifiant", user.email],
            ["Poste", [user.jobTitle, user.department].filter(Boolean).join(", ") || "Non renseigné"],
            ["Manager", user.manager?.name ?? "Non renseigné"],
            ["Lien valable jusqu'au", dateFormat.format(user.activationExpires!)],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="panel p-7 sm:p-9">
        <h2 className="section-title">Choisir mon mot de passe</h2>
        <div className="mt-6">
          <PasswordForm action={activateAccount} hidden={{ token }} submitLabel="Activer mon compte" />
        </div>
      </div>
    </div>
  );
}

export default function ActivationPage(props: PageProps<"/activation/[token]">) {
  return (
    <Suspense fallback={<Loading label="Vérification du lien…" />}>
      <ActivationContent {...props} />
    </Suspense>
  );
}
