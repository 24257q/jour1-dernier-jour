import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loading } from "@/components/loading";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/dal";
import { getI18n } from "@/i18n/server";
import { Ez } from "@/components/easy";
import { EasyToggle } from "@/components/display-prefs";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.login };
}

async function LoginPageContent({ searchParams }: PageProps<"/[lang]/login">) {
  const [{ ferme }, i18n] = await Promise.all([searchParams, getI18n()]);
  const { dict } = i18n;
  const l = dict.login;

  // Déjà connecté avec un compte actif : directement à son espace.
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <div className="grid min-h-[calc(100dvh-8rem)] place-items-center px-4 py-6 sm:py-16">
      <div className="card w-full max-w-md p-5 sm:p-10">
        <div aria-hidden="true">
          <Brand name={dict.meta.app} compact />
        </div>
        <h1 className="page-title mt-4 sm:mt-6">{l.title}</h1>
        <p className="mt-2 text-muted">
          <Ez {...i18n.ez("login.lede")} />
        </p>

        {ferme && (
          <p role="alert" className="alert alert-warn mt-6">
            {l.closed}
          </p>
        )}

        <div className="mt-6 sm:mt-8">
          <LoginForm />
        </div>

        <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
          <Ez {...i18n.ez("login.newcomer")} />
        </p>
        <div className="mt-4">
          <EasyToggle label={dict.nav.easy} hint={dict.nav.easyHint} />
        </div>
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
