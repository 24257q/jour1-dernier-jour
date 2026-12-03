"use client";

import { createContext, useContext, useMemo } from "react";
import type { Locale } from "./config";
import type { Dict } from "./dictionaries/fr";
import { createTranslator } from "./translate";

const I18nContext = createContext<{ locale: Locale; dict: Dict } | null>(null);

export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  return <I18nContext.Provider value={{ locale, dict }}>{children}</I18nContext.Provider>;
}

/** Traducteur pour les composants client. */
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n doit être utilisé dans <I18nProvider>.");
  const { dict, locale } = ctx;
  return useMemo(() => createTranslator(dict, locale), [dict, locale]);
}
