import { NextResponse, type NextRequest } from "next/server";
import { decrypt } from "@/lib/session";
import { LOCALE_COOKIE, isLocale, negotiate } from "@/i18n/config";

/**
 * 1. Langue : les adresses restent sans préfixe (/dashboard). La langue vient
 *    du cookie « lang », sinon du navigateur (Accept-Language). La requête est
 *    réécrite en interne vers /fr/dashboard, /en/dashboard ou /ar/dashboard.
 *    Une adresse préfixée (/ar/login) choisit la langue puis redirige vers
 *    l'adresse sans préfixe : pratique pour partager un lien dans une langue.
 * 2. Accès : vérification « optimiste » du cookie de session (sans base de
 *    données). La vérification complète est faite par la DAL dans chaque page.
 *    /login n'est pas renvoyé vers /dashboard ici : la page le fait elle-même,
 *    après avoir vérifié en base que le compte est encore actif.
 */

const PROTECTED_PREFIXES = ["/dashboard", "/demandes", "/departs", "/onboarding", "/compte", "/comptes"];
const ONE_YEAR = 60 * 60 * 24 * 365;

export default async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Adresse préfixée par une langue : on mémorise la langue et on retire le préfixe.
  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const rest = pathname.slice(first.length + 1) || "/";
    const res = NextResponse.redirect(new URL(`${rest}${search}`, req.nextUrl));
    res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
    return res;
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isProtected && !(await decrypt(req.cookies.get("session")?.value))) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  const cookie = req.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie) ? cookie : negotiate(req.headers.get("accept-language"));
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|ico|webmanifest|txt)$).*)"],
};
