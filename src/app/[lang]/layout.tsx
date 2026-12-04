import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SiteHeader, SiteHeaderFallback } from "@/components/site-header";
import { Brand } from "@/components/brand";
import { I18nProvider } from "@/i18n/client";
import { DICTIONARIES, getI18n } from "@/i18n/server";
import { LOCALES, dirOf } from "@/i18n/config";

// Latin : Geist, une grotesque nette dessinée pour les interfaces.
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

// Chiffres des cartes de mesure : Geist Mono, chasse fixe.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

// Arabe : IBM Plex Sans Arabic, de la même famille d'esprit (sobre, technique).
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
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
      className={`${geist.variable} ${geistMono.variable} ${plexArabic.variable} h-full antialiased`}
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
          <footer>
            <div className="container-page flex items-center gap-2.5 py-5 text-[0.8125rem] text-muted">
              <Brand name={dict.meta.app} compact />
              <p>© 2026 {dict.meta.app}</p>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
