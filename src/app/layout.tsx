import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader, SiteHeaderFallback } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Jour 1 – Dernier jour",
  description:
    "Cycle de vie complet d'un compte utilisateur : demande, validation, activation, départ.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#contenu" className="skip-link">
          Aller au contenu principal
        </a>
        <Suspense fallback={<SiteHeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main id="contenu" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <footer className="border-t border-border px-4 py-4 text-center text-sm text-muted">
          Nuit de l&apos;Info — Défi FläktGroup ·{" "}
          <Link href="/choix" className="underline underline-offset-2">
            Nos choix de conception
          </Link>
        </footer>
      </body>
    </html>
  );
}
