"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Liens de navigation ; la page courante est signalée par aria-current. */
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-wrap items-stretch gap-x-1">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <li key={link.href} className="flex">
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center px-3 py-4 text-[0.9375rem] font-medium ${
                active ? "text-white" : "text-white/80 hover:text-white"
              }`}
            >
              {link.label}
              {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-1 rounded-t bg-signal" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
