import type { Metadata } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader, SiteHeaderFallback } from "@/components/site-header";

// Une grotesque d'origine scandinave, comme FläktGroup : une seule famille pour tout.
const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Jour 1 – Dernier jour",
  description:
    "Cycle de vie complet d'un compte utilisateur : demande, validation, activation, départ.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${familjen.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="skip-link">
          Aller au contenu principal
        </a>
        <Suspense fallback={<SiteHeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main id="contenu" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
            <p>Nuit de l&apos;Info 2026, défi FläktGroup « Jour 1 – Dernier jour ».</p>
            <p className="flex gap-5">
              <Link href="/choix" className="link">
                Nos choix de conception
              </Link>
              <a href="https://github.com/24257q/jour1-dernier-jour" className="link">
                Code source
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
