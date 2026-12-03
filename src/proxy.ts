import { NextResponse, type NextRequest } from "next/server";
import { decrypt } from "@/lib/session";

/**
 * Vérification « optimiste » : on lit seulement le cookie (pas de base de
 * données). La vérification complète est faite par la DAL dans chaque page.
 * Le proxy ne renvoie PAS /login vers /dashboard : il ne sait pas si le
 * compte est encore actif (ce serait une boucle pour un compte fermé).
 * C'est la page /login qui le fait, après vérification en base.
 */

const PROTECTED_PREFIXES = ["/dashboard", "/demandes", "/departs", "/notifications", "/onboarding", "/compte", "/comptes"];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );

  const session = await decrypt(req.cookies.get("session")?.value);

  if (isProtected && !session) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|ico)$).*)"],
};
