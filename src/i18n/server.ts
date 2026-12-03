import { lang } from "next/root-params";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { createTranslator } from "./translate";
import { fr } from "./dictionaries/fr";
import { en } from "./dictionaries/en";
import { ar } from "./dictionaries/ar";

export const DICTIONARIES = { fr, en, ar };

/** Langue de la page en cours (segment racine [lang]). */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** Traducteur pour les composants serveur. */
export const getI18n = cache(async () => {
  const locale = await getLocale();
  return createTranslator(DICTIONARIES[locale], locale);
});
