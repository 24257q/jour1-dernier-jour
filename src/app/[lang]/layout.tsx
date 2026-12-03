import type { Metadata } from "next";
import { Readex_Pro } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader, SiteHeaderFallback } from "@/components/site-header";
import { Brand } from "@/components/brand";
import { I18nProvider } from "@/i18n/client";
import { DICTIONARIES, getI18n } from "@/i18n/server";
import { LOCALES, dirOf } from "@/i18n/config";

// Une seule famille, dessinée à la fois pour l'alphabet latin et l'arabe.
const readex = Readex_Pro({
  variable: "--font-readex",
  subsets: ["latin", "arabic"],
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: { default: dict.meta.app, template: `%s · ${dict.meta.app}` },
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, dict } = await getI18n();
  return (
    <html lang={locale} dir={dirOf(locale)} className={`${readex.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale} dict={DICTIONARIES[locale]}>
          <a href="#contenu" className="skip-link">
            {dict.nav.skip}
          </a>
          <Suspense fallback={<SiteHeaderFallback />}>
            <SiteHeader />
          </Suspense>
          <main id="contenu" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <footer className="border-t border-line bg-surface">
            <div className="container-page flex flex-wrap items-center justify-between gap-4 py-7 text-sm text-muted">
              <div className="flex items-center gap-4">
                <Brand name={dict.meta.app} compact />
                <p>{dict.nav.footer}</p>
              </div>
              <p className="flex gap-5">
                <Link href="/choix" className="link">
                  {dict.meta.choices}
                </Link>
                <a href="https://github.com/24257q/jour1-dernier-jour" className="link">
                  {dict.nav.source}
                </a>
              </p>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
