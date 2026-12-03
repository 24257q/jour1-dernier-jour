import type { Metadata } from "next";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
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

  const access = (u: (typeof users)[number], compact = false) => {
    const live = u.status === "ACTIVE" || u.status === "CLOSURE_SCHEDULED";
    const linkValid = u.activationToken && u.activationExpires && u.activationExpires > now;
    if (!live) return <span className="text-sm text-muted">{a.noAccess}</span>;
    if (linkValid) return <ActivationLink token={u.activationToken!} name={u.name} />;
    return (
      <form action={issueActivationLink}>
        <input type="hidden" name="userId" value={u.id} />
        <button
          type="submit"
          className={
            compact
              ? "-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline"
              : "btn btn-secondary btn-sm"
          }
        >
          {compact && <KeyRound aria-hidden="true" size={15} />}
          {u.passwordHash ? a.reset : a.newLink}
          <span className="sr-only"> {format(a.forName, { name: u.name })}</span>
        </button>
      </form>
    );
  };
  const stateOf = (u: (typeof users)[number]) => (!u.passwordHash && u.status === "ACTIVE" ? "PENDING" : u.status);

  return (
    <>
    <ul className="card m-list mt-4 sm:hidden [&>li]:gap-y-1">
      {users.map((u) => (
        <li key={u.id} className="flex-wrap">
          <Avatar name={u.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{u.name}</p>
            <p className="truncate text-sm text-muted">{dict.roles[u.role].label}</p>
          </div>
          <Badge tone={TONE[stateOf(u)]}>{dict.account[stateOf(u)]}</Badge>
          <div className="w-full ps-11">{access(u, true)}</div>
        </li>
      ))}
    </ul>
    <div className="card mt-8 hidden overflow-x-auto sm:block">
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
            const key = stateOf(u);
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
                <td className="min-w-[22rem]">{access(u)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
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
