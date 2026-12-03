import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { ActivationLink } from "@/components/activation-link";
import { Avatar, Badge } from "@/components/status-badge";
import { issueActivationLink } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ROLE_ORDER } from "@/lib/roles";
import { getI18n } from "@/i18n/server";
import type { AccountStatus } from "@/generated/prisma/enums";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.accounts };
}

const TONE: Record<AccountStatus | "PENDING", string> = {
  PENDING: "badge-warn",
  ACTIVE: "badge-ok",
  CLOSURE_SCHEDULED: "badge-warn",
  CLOSED: "badge-neutral",
  DELETED: "badge-neutral",
};

async function AccountsContent() {
  const [, i18n] = await Promise.all([requireUser(["ADMIN"]), getI18n()]);
  const { dict, format } = i18n;
  const a = dict.accounts;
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
  users.sort((x, y) => ROLE_ORDER.indexOf(x.role) - ROLE_ORDER.indexOf(y.role));

  return (
    <div className="card mt-8 overflow-x-auto">
      <table className="data-table">
        <caption className="sr-only">{a.caption}</caption>
        <thead>
          <tr>
            <th scope="col">{a.person}</th>
            <th scope="col">{a.space}</th>
            <th scope="col">{a.state}</th>
            <th scope="col">{a.access}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const pending = !u.passwordHash && u.status === "ACTIVE";
            const key = pending ? "PENDING" : u.status;
            const live = u.status === "ACTIVE" || u.status === "CLOSURE_SCHEDULED";
            const linkValid = u.activationToken && u.activationExpires && u.activationExpires > now;
            return (
              <tr key={u.id}>
                <th scope="row" className="font-medium">
                  <span className="flex items-center gap-3">
                    <Avatar name={u.name} />
                    <span>
                      {u.name}
                      <span dir="ltr" className="block text-sm font-normal text-muted">
                        {u.email}
                      </span>
                    </span>
                  </span>
                </th>
                <td>{dict.roles[u.role].label}</td>
                <td>
                  <Badge tone={TONE[key]}>{dict.account[key]}</Badge>
                </td>
                <td className="min-w-[22rem]">
                  {!live ? (
                    <span className="text-muted">{a.noAccess}</span>
                  ) : linkValid ? (
                    <ActivationLink token={u.activationToken!} name={u.name} />
                  ) : (
                    <form action={issueActivationLink}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button type="submit" className="btn btn-secondary btn-sm">
                        {u.passwordHash ? a.reset : a.newLink}
                        <span className="sr-only"> {format(a.forName, { name: u.name })}</span>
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

export default async function AccountsPage() {
  const { dict } = await getI18n();
  return (
    <div className="page">
      <h1 className="page-title">{dict.accounts.title}</h1>
      <p className="lede">{dict.accounts.lede}</p>
      <Suspense fallback={<Loading label={dict.common.loading} />}>
        <AccountsContent />
      </Suspense>
    </div>
  );
}
