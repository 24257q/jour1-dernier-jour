import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Check, KeyRound } from "lucide-react";
import { Loading } from "@/components/loading";
import { prisma } from "@/lib/prisma";
import { initDemoData } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";
import { getI18n } from "@/i18n/server";
import { LoginForm, UseDemoEmail } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.login };
}

/** Adresses des comptes de démonstration (le mot de passe n'est jamais affiché). */
const DEMO_ACCOUNTS = [
  ["admin", "admin@demo.fr"],
  ["hr", "rh@demo.fr"],
  ["it", "it@demo.fr"],
  ["manager", "manager@demo.fr"],
  ["yanis", "yanis@demo.fr"],
  ["paul", "paul@demo.fr"],
] as const;

async function LoginPageContent({ searchParams }: PageProps<"/[lang]/login">) {
  const [{ ferme }, { dict }] = await Promise.all([searchParams, getI18n()]);
  const l = dict.login;

  // Déjà connecté avec un compte actif : directement à son espace.
  if (await getCurrentUser()) redirect("/dashboard");

  const empty = (await prisma.user.count()) === 0;

  return (
    <div className="container-page grid grid-cols-1 gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
      <aside className="on-dark surface-ink relative hidden overflow-hidden rounded-[28px] p-10 lg:sticky lg:top-24 lg:flex lg:min-h-[32rem] lg:flex-col lg:justify-between lg:self-start">
        <h2 className="tracking-display max-w-sm text-4xl font-bold leading-tight">{l.asideTitle}</h2>
        <ul className="mt-10 space-y-4">
          {l.asidePoints.map((p) => (
            <li key={p} className="flex items-start gap-3 text-white/85">
              <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-aqua/15 text-aqua">
                <Check size={14} strokeWidth={3} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-6">
        <div className="card p-7 sm:p-10">
          <h1 className="page-title">{l.title}</h1>
          <p className="mt-2 text-muted">{l.lede}</p>

          {ferme && (
            <p role="alert" className="alert alert-warn mt-6">
              {l.closed}
            </p>
          )}

          <div className="mt-8">
            {empty ? (
              <div>
                <p className="alert alert-warn">{l.empty}</p>
                <form action={initDemoData} className="mt-4">
                  <button type="submit" className="btn btn-primary w-full">
                    {l.createDemo}
                  </button>
                </form>
              </div>
            ) : (
              <LoginForm />
            )}
          </div>

          <p className="mt-6 text-sm text-muted">{l.newcomer}</p>
        </div>

        <section aria-labelledby="demo-title" className="card overflow-hidden">
          <div className="card-pad pb-4">
            <h2 id="demo-title" className="section-title flex items-center gap-2.5">
              <KeyRound aria-hidden="true" size={20} className="text-brand" />
              {l.demoTitle}
            </h2>
            <p className="mt-2 text-[0.9375rem] text-muted">{l.demoText}</p>
          </div>
          <div className="overflow-x-auto border-t border-line">
            <table className="data-table">
              <caption className="sr-only">{l.demoTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{l.demoRole}</th>
                  <th scope="col">{l.demoEmail}</th>
                  <th scope="col">
                    <span className="sr-only">{l.use}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {DEMO_ACCOUNTS.map(([key, email]) => (
                  <tr key={email}>
                    <th scope="row" className="font-medium">
                      {l.demo[key]}
                    </th>
                    <td dir="ltr" className="text-muted rtl:text-end">
                      {email}
                    </td>
                    <td className="text-end">{!empty && <UseDemoEmail email={email} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default async function LoginPage(props: PageProps<"/[lang]/login">) {
  const { dict } = await getI18n();
  return (
    <Suspense fallback={<Loading label={dict.common.loading} />}>
      <LoginPageContent {...props} />
    </Suspense>
  );
}
