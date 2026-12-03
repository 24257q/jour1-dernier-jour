import Link from "next/link";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { ROLE_INFO } from "@/lib/roles";
import { NavLinks } from "@/components/nav-links";
import type { Role } from "@/generated/prisma/enums";

/** Chaque rôle a son propre espace : seuls ses liens apparaissent. */
const NAV: Record<Role, { href: string; label: string }[]> = {
  EMPLOYEE: [
    { href: "/dashboard", label: "Mon espace" },
    { href: "/onboarding", label: "Mon accueil" },
  ],
  HR: [
    { href: "/dashboard", label: "Tableau de bord" },
    { href: "/demandes", label: "Demandes" },
    { href: "/departs", label: "Départs" },
  ],
  IT: [
    { href: "/dashboard", label: "Tableau de bord" },
    { href: "/demandes", label: "Demandes" },
    { href: "/departs", label: "Départs" },
  ],
  MANAGER: [
    { href: "/dashboard", label: "Tableau de bord" },
    { href: "/demandes", label: "Demandes" },
    { href: "/departs", label: "Départs" },
  ],
  ADMIN: [
    { href: "/dashboard", label: "Tableau de bord" },
    { href: "/demandes", label: "Demandes" },
    { href: "/departs", label: "Départs" },
    { href: "/comptes", label: "Comptes" },
  ],
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <header className="on-ink bg-ink text-white">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5"
      >
        {children}
      </nav>
    </header>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <Shell>
      <div className="flex flex-wrap items-center gap-x-6">
        <Link href={user ? "/dashboard" : "/"} className="py-4">
          <Brand />
        </Link>
        {user && <NavLinks links={NAV[user.role]} />}
      </div>

      {user ? (
        <div className="flex items-center gap-4 py-3">
          <Link href="/compte" className="group text-right leading-tight">
            <span className="block text-[0.9375rem] font-semibold group-hover:underline">{user.name}</span>
            <span className="block text-sm text-white/75">
              Espace {ROLE_INFO[user.role].label.toLowerCase()}
            </span>
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-md border border-white/50 px-3 py-1.5 text-sm font-medium hover:border-white hover:bg-white/10"
            >
              Se déconnecter
            </button>
          </form>
        </div>
      ) : (
        <Link
          href="/login"
          className="rounded-md bg-signal px-4 py-2 text-[0.9375rem] font-semibold text-ink hover:bg-[#f7cf6c]"
        >
          Se connecter
        </Link>
      )}
    </Shell>
  );
}

/** Affiché pendant le chargement de la session (même structure, sans compte). */
export function SiteHeaderFallback() {
  return (
    <Shell>
      <Link href="/" className="py-4">
        <Brand />
      </Link>
    </Shell>
  );
}
