import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PasswordForm } from "@/components/password-form";
import { activateAccount } from "@/app/actions/auth";
import { prisma } from "@/lib/prisma";
import { getI18n } from "@/i18n/server";
import { Ez } from "@/components/easy";
import { EasyToggle } from "@/components/display-prefs";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: dict.meta.activation,
    referrer: "no-referrer", // le jeton de l'URL ne part jamais vers un autre site
  };
}

async function ActivationContent({ params }: PageProps<"/[lang]/activation/[token]">) {
  const [{ token }, i18n] = await Promise.all([params, getI18n()]);
  const a = i18n.dict.activation;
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
        <div className="card card-pad text-center sm:p-12">
          <h1 className="page-title">{a.invalidTitle}</h1>
          <p className="lede mx-auto">
            <Ez {...i18n.ez("activation.invalidText")} />
          </p>
          <Link href="/login" className="btn btn-primary mt-8">
            {a.toLogin}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
      <div className="lg:pt-6">
        <p className="eyebrow">{a.eyebrow}</p>
        <h1 className="page-title mt-2">{i18n.format(a.welcome, { name: user.name })}</h1>
        <p className="lede">
          <Ez {...i18n.ez("activation.lede")} />
        </p>
        <div className="mt-5">
          <EasyToggle label={i18n.dict.nav.easy} hint={i18n.dict.nav.easyHint} />
        </div>
        <dl className="card mt-8 max-w-lg divide-y divide-line">
          {[
            [a.id, user.email],
            [a.job, [user.jobTitle, user.department].filter(Boolean).join(", ") || a.notSet],
            [a.manager, user.manager?.name ?? a.notSet],
            [a.until, i18n.day(user.activationExpires!)],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="card p-7 sm:p-9">
        <h2 className="section-title">{a.formTitle}</h2>
        <div className="mt-6">
          <PasswordForm action={activateAccount} hidden={{ token }} submitLabel={a.submit} />
        </div>
      </div>
    </div>
  );
}

export default async function ActivationPage(props: PageProps<"/[lang]/activation/[token]">) {
  const { dict } = await getI18n();
  return (
    <Suspense fallback={<Loading label={dict.common.loading} />}>
      <ActivationContent {...props} />
    </Suspense>
  );
}
