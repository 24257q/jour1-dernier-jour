"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  Check,
  ChevronDown,
  DoorOpen,
  Inbox,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Sun,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/config";

const ICONS = {
  dashboard: LayoutDashboard,
  requests: Inbox,
  departures: DoorOpen,
  accounts: Users,
  onboarding: Sparkles,
  account: UserRound,
};
export type IconName = keyof typeof ICONS;
export type NavItem = { href: string; label: string; icon: IconName };

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Ferme un panneau au clic à l'extérieur ou avec Échap (le focus revient au bouton). */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        ref.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

/** Navigation principale (grand écran) : la page courante est signalée par aria-current. */
export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="hidden items-center gap-1 lg:flex">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.9375rem] font-medium transition-colors ${
                active ? "bg-ink text-surface" : "text-muted hover:bg-ink/5 hover:text-ink"
              }`}
            >
              <Icon aria-hidden="true" size={17} strokeWidth={2} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Choix de la langue : mémorisé dans un cookie, puis la page est rechargée. */
export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();

  // Un lien /ar/page : le serveur mémorise la langue (cookie) puis revient à /page.
  const pathname = usePathname();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-2.5 text-sm font-medium text-ink hover:border-line-strong sm:px-3"
      >
        <Languages aria-hidden="true" size={17} />
        <span className="sr-only">{label} : </span>
        <span lang={current} className="hidden xl:inline">
          {LOCALE_NAMES[current]}
        </span>
        <span lang={current} aria-hidden="true" className="text-xs font-semibold uppercase xl:hidden">
          {current}
        </span>
        <span lang={current} className="sr-only xl:hidden">
          {LOCALE_NAMES[current]}
        </span>
        <ChevronDown aria-hidden="true" size={15} />
      </button>
      {open && (
        <ul
          id={id}
          className="absolute end-0 top-12 z-50 w-44 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-soft"
        >
          {LOCALES.map((locale) => (
            <li key={locale}>
              <a
                href={`/${locale}${pathname === "/" ? "" : pathname}`}
                lang={locale}
                hrefLang={locale}
                aria-current={locale === current ? "true" : undefined}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[0.9375rem] hover:bg-mist"
              >
                {LOCALE_NAMES[locale]}
                {locale === current && <Check aria-hidden="true" size={16} className="text-brand" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Thème courant, lu sur <html data-theme> (posé avant le rendu par le script du layout). */
function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

/** Interrupteur « mode sombre », mémorisé dans le navigateur. */
export function ThemeToggle({ label }: { label: string }) {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }
  // Les deux icônes sont rendues ; le CSS montre la bonne dès le premier affichage.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      title={label}
      className="inline-grid h-9 w-9 place-items-center rounded-full border border-line text-ink hover:border-line-strong sm:h-10 sm:w-10"
    >
      <Moon aria-hidden="true" size={17} className="theme-when-light" />
      <Sun aria-hidden="true" size={17} className="theme-when-dark" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

type UserInfo = { name: string; space: string; initials: string };

/** Menu du compte (grand écran) : « Mon compte » et déconnexion. */
export function UserMenu({
  user,
  accountLabel,
  logoutLabel,
  logout,
}: {
  user: UserInfo;
  accountLabel: string;
  logoutLabel: string;
  logout: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  return (
    <div ref={ref} className="relative hidden lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-full border border-line py-1 pe-2 ps-1 text-start hover:border-line-strong xl:pe-3"
      >
        <span aria-hidden="true" className="avatar h-8 w-8 bg-night text-white">
          {user.initials}
        </span>
        <span className="sr-only leading-tight xl:not-sr-only">
          <span className="block text-sm font-semibold">{user.name}</span>
          <span className="block text-xs text-muted">{user.space}</span>
        </span>
        <ChevronDown aria-hidden="true" size={15} className="text-muted" />
      </button>
      {open && (
        <div id={id} className="absolute end-0 top-14 z-50 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-soft">
          <Link
            href="/compte"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.9375rem] hover:bg-mist"
          >
            <UserRound aria-hidden="true" size={17} />
            {accountLabel}
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-[0.9375rem] text-danger hover:bg-danger-soft"
            >
              <LogOut aria-hidden="true" size={17} className="rtl:-scale-x-100" />
              {logoutLabel}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Menu complet sur petit écran. */
export function MobileMenu({
  items,
  user,
  labels,
  logout,
}: {
  items: NavItem[];
  user: UserInfo;
  labels: { open: string; close: string; account: string; logout: string };
  logout: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const pathname = usePathname();
  const id = useId();
  const all: NavItem[] = [...items, { href: "/compte", label: labels.account, icon: "account" }];
  return (
    <div ref={ref} className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="grid h-10 w-10 place-items-center rounded-full border border-line hover:border-line-strong"
      >
        {open ? <X aria-hidden="true" size={19} /> : <Menu aria-hidden="true" size={19} />}
        <span className="sr-only">{open ? labels.close : labels.open}</span>
      </button>
      {open && (
        <div id={id} className="absolute inset-x-0 top-full border-b border-line bg-surface shadow-soft">
          <div className="container-page py-4">
            <p className="flex items-center gap-3 border-b border-line pb-4">
              <span aria-hidden="true" className="avatar bg-night text-white">
                {user.initials}
              </span>
              <span className="leading-tight">
                <span className="block font-semibold">{user.name}</span>
                <span className="block text-sm text-muted">{user.space}</span>
              </span>
            </p>
            <ul className="mt-2">
              {all.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 font-medium ${active ? "bg-ink text-surface" : "hover:bg-mist"}`}
                    >
                      <Icon aria-hidden="true" size={18} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <form action={logout} className="mt-2 border-t border-line pt-2">
              <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 font-medium text-danger hover:bg-danger-soft">
                <LogOut aria-hidden="true" size={18} className="rtl:-scale-x-100" />
                {labels.logout}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
