import type { Metadata } from "next";
import { Bricolage_Grotesque, Readex_Pro } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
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

// Titres latins : une grotesque expressive ; l'arabe retombe sur Readex Pro.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

// Thème et « lecture facile », appliqués avant le premier rendu (pas d'éclair).
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;if(localStorage.getItem("easy")==="on")document.documentElement.dataset.easy="on"}catch(e){}`;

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
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${readex.variable} ${bricolage.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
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
            <div className="container-page flex items-center gap-3 py-6 text-sm text-muted">
              <Brand name={dict.meta.app} compact />
              <p>© 2026 {dict.meta.app}</p>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
