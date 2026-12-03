/** Langues de l'interface. Le français est la langue par défaut. */
export const LOCALES = ["fr", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Sens de lecture : l'arabe s'écrit de droite à gauche. */
export function dirOf(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Étiquette Intl : chiffres latins en arabe, comme au Maghreb. */
export function intlTag(locale: Locale) {
  return locale === "ar" ? "ar-u-nu-latn" : locale === "en" ? "en-GB" : "fr-FR";
}

/** Nom de chaque langue, écrit dans cette langue. */
export const LOCALE_NAMES: Record<Locale, string> = { fr: "Français", en: "English", ar: "العربية" };

/** Choisit la langue à partir de l'en-tête Accept-Language du navigateur. */
export function negotiate(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const prefs = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return prefs.find((p) => isLocale(p.lang))?.lang as Locale | undefined ?? DEFAULT_LOCALE;
}
