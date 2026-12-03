import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Brand } from "@/components/brand";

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
        <main id="contenu" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <footer className="border-t border-border px-4 py-4 text-center text-sm text-muted">
          Nuit de l&apos;Info — Défi FläktGroup
        </footer>
      </body>
    </html>
  );
}
