import type { Metadata } from "next";
import { Suspense } from "react";
import { Globe2, Lock } from "lucide-react";
import { Loading } from "@/components/loading";
import { Avatar } from "@/components/status-badge";
import { PasswordForm } from "@/components/password-form";
import { changePassword } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getI18n } from "@/i18n/server";
import { TimeZoneForm } from "@/components/time-zone-form";
import { TIME_ZONES } from "@/lib/time-zones";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.account };
}

async function AccountContent() {
  const [session, i18n] = await Promise.all([requireUser(), getI18n()]);
  const { dict } = i18n;
  const m = dict.me;
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    select: { name: true, email: true, role: true, jobTitle: true, department: true, timeZone: true, manager: { select: { name: true } } },
  });

  const now = new Date();
  // « heure du Golfe — Dubai (14:05) », dans la langue de la page.
  function zoneLabel(tz: string) {
    const { time, zone } = i18n.localTime(now, tz);
    return `${zone} — ${tz.split("/").pop()!.replace(/_/g, " ")} (${time})`;
  }
  const options = TIME_ZONES.map((tz) => ({ value: tz, label: zoneLabel(tz) }));

  return (
    <div className="page grid grid-cols-1 items-start gap-5 sm:gap-8 lg:grid-cols-2 lg:gap-12">
      <div>
        <h1 className="page-title">{m.title}</h1>
        <p className="lede">{m.lede}</p>
        <div className="card mt-5 overflow-hidden sm:mt-8">
          <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
            <Avatar name={user.name} className="h-12 w-12 bg-night text-base text-white" />
            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="text-sm text-muted">{dict.roles[user.role].label}</p>
            </div>
          </div>
          <dl className="divide-y divide-line">
            {[
              [m.id, user.email],
              [m.space, dict.roles[user.role].label],
              [m.job, user.jobTitle ?? m.notSet],
              [m.department, user.department ?? m.notSet],
              [m.manager, user.manager?.name ?? m.noManager],
              [m.tz, zoneLabel(user.timeZone)],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4 sm:px-6 sm:py-3.5">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="space-y-5 sm:space-y-8 lg:mt-[7.5rem]">
      <section aria-labelledby="pwd-title" className="card p-4 sm:p-9">
        <h2 id="pwd-title" className="section-title flex items-center gap-2.5">
          <Lock aria-hidden="true" size={19} className="text-brand" />
          {m.pwdTitle}
        </h2>
        <div className="mt-4 sm:mt-6">
          <PasswordForm action={changePassword} askCurrent submitLabel={m.pwdSubmit} />
        </div>
      </section>
      <section aria-labelledby="tz-title" className="card p-4 sm:p-9">
        <h2 id="tz-title" className="section-title flex items-center gap-2.5">
          <Globe2 aria-hidden="true" size={19} className="text-brand" />
          {m.tzTitle}
        </h2>
        <p className="mt-1.5 text-muted">{m.tzLede}</p>
        <div className="mt-4 sm:mt-5">
          <TimeZoneForm
            options={options}
            current={user.timeZone}
            labels={{ field: m.tzLabel, save: m.tzSave, saved: m.tzSaved }}
          />
        </div>
      </section>
      </div>
    </div>
  );
}

export default async function AccountPage() {
  const { dict } = await getI18n();
  return (
    <Suspense fallback={<Loading label={dict.common.loading} />}>
      <AccountContent />
    </Suspense>
  );
}
