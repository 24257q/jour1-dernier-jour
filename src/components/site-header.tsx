import Link from "next/link";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { ROLE_INFO } from "@/lib/roles";
import { NavLinks } from "@/components/nav-links";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-border">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3"
      >
        <Link href={user ? "/dashboard" : "/"} className="font-semibold">
          <Brand />
        </Link>

        {user && (
          <NavLinks
            links={
              user.role === "EMPLOYEE"
                ? [
                    { href: "/dashboard", label: "Tableau de bord" },
                    { href: "/onboarding", label: "Mon accueil" },
                  ]
                : [
                    { href: "/dashboard", label: "Tableau de bord" },
                    { href: "/demandes", label: "Demandes" },
                    { href: "/departs", label: "Départs" },
                  ]
            }
          />
        )}

        {user ? (
          <div className="flex items-center gap-4">
            <p className="text-sm">
              <span className="font-medium">{user.name}</span>
              <span className="text-muted"> · {ROLE_INFO[user.role].label}</span>
            </p>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
              >
                Se déconnecter
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/login"
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Se connecter
          </Link>
        )}
      </nav>
    </header>
  );
}

/** Affiché pendant le chargement de la session (même structure, sans compte). */
export function SiteHeaderFallback() {
  return (
    <header className="border-b border-border">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3"
      >
        <Link href="/" className="font-semibold">
          <Brand />
        </Link>
      </nav>
    </header>
  );
}
