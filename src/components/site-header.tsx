import Link from "next/link";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { getI18n } from "@/i18n/server";
import type { Role } from "@/generated/prisma/enums";
import { DesktopNav, LanguageSwitcher, MobileMenu, UserMenu, type NavItem } from "./header-client";

type NavDict = Awaited<ReturnType<typeof getI18n>>["dict"]["nav"];

/** Chaque rôle a son propre espace : seuls ses liens apparaissent. */
function navFor(role: Role, n: NavDict): NavItem[] {
  if (role === "EMPLOYEE")
    return [
      { href: "/dashboard", label: n.mySpace, icon: "dashboard" },
      { href: "/onboarding", label: n.onboarding, icon: "onboarding" },
    ];
  const items: NavItem[] = [
    { href: "/dashboard", label: n.dashboard, icon: "dashboard" },
    { href: "/demandes", label: n.requests, icon: "requests" },
    { href: "/departs", label: n.departures, icon: "departures" },
  ];
  if (role === "ADMIN") items.push({ href: "/comptes", label: n.accounts, icon: "accounts" });
  return items;
}

function Shell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl backdrop-saturate-150">
      <nav aria-label={label} className="container-page relative flex h-16 items-center gap-4">
        {children}
      </nav>
    </header>
  );
}

export async function SiteHeader() {
  const [user, i18n] = await Promise.all([getCurrentUser(), getI18n()]);
  const { dict, locale, format } = i18n;
  const n = dict.nav;

  const info = user && {
    name: user.name,
    space: format(n.space, { role: dict.roles[user.role].space }),
    initials: user.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join(""),
  };

  return (
    <Shell label={n.main}>
      <Link href={user ? "/dashboard" : "/"} className="me-2 rounded-xl">
        <Brand name={dict.meta.app} />
      </Link>
      {user && <DesktopNav items={navFor(user.role, n)} />}
      <div className="ms-auto flex items-center gap-2.5">
        {!user && (
          <Link href="/choix" className="hidden rounded-full px-3 py-2 text-[0.9375rem] font-medium text-muted hover:text-ink sm:block">
            {n.choices}
          </Link>
        )}
        <LanguageSwitcher current={locale} label={n.language} />
        {info ? (
          <>
            <UserMenu user={info} accountLabel={n.account} logoutLabel={n.logout} logout={logout} />
            <MobileMenu
              items={navFor(user.role, n)}
              user={info}
              labels={{ open: n.openMenu, close: n.closeMenu, account: n.account, logout: n.logout }}
              logout={logout}
            />
          </>
        ) : (
          <Link href="/login" className="btn btn-primary btn-sm h-10 px-4">
            {n.login}
          </Link>
        )}
      </div>
    </Shell>
  );
}

/** Affiché pendant le chargement de la session (même hauteur, sans compte). */
export async function SiteHeaderFallback() {
  const { dict } = await getI18n();
  return (
    <Shell label={dict.nav.main}>
      <Link href="/" className="rounded-xl">
        <Brand name={dict.meta.app} />
      </Link>
    </Shell>
  );
}
