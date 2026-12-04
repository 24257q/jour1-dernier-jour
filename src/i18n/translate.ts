import { intlTag, type Locale } from "./config";
import type { Dict } from "./dictionaries/fr";
import { EASY, type TextPath } from "./easy";

/**
 * Traduction partagée serveur / navigateur.
 * - Les textes contiennent des paramètres {nom}.
 * - Une date ISO en paramètre est affichée au format de la langue.
 * - Les paramètres « status », « stage » et « equipment » sont eux-mêmes traduits.
 * - Les messages renvoyés par les actions serveur sont des clés (« errors.required »)
 *   ou des objets { k, p } : ils sont traduits ici, dans la langue de l'utilisateur.
 */

export type Msg = string | { k: string; p?: Record<string, Param> };
export type Param = string | number | string[] | null | undefined;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/;

export function lookup(dict: Dict, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

export function createTranslator(dict: Dict, locale: Locale) {
  const tag = intlTag(locale);
  const dayFmt = new Intl.DateTimeFormat(tag, { dateStyle: "long", timeZone: "Europe/Paris" });
  const shortFmt = new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeZone: "Europe/Paris" });
  const timeFmt = new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });
  const listFmt = new Intl.ListFormat(tag, { style: "long", type: "conjunction" });
  const daysFmt = new Intl.NumberFormat(tag, { style: "unit", unit: "day", unitDisplay: "long" });
  const hoursFmt = new Intl.NumberFormat(tag, { style: "unit", unit: "hour", unitDisplay: "long" });

  const equipment = (item: string) => (dict.equipment as Record<string, string>)[item] ?? item;

  function param(name: string, value: Param): string {
    if (value == null) return "";
    if (Array.isArray(value)) return value.length ? listFmt.format(value.map(equipment)) : dict.common.none;
    const s = String(value);
    if (name === "status") return (dict.status as Record<string, string>)[s] ?? s;
    if (name === "stage") return (dict.handoff.stages as Record<string, string>)[s] ?? s;
    if (ISO_DATE.test(s)) return dayFmt.format(new Date(s));
    return s;
  }

  function format(template: string, params?: Record<string, Param>) {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_, name: string) => param(name, params[name]));
  }

  return {
    locale,
    dict,
    format,
    /** Traduit une clé (« login.title ») ; la clé elle-même si elle est inconnue. */
    t(key: string, params?: Record<string, Param>) {
      return format(lookup(dict, key) ?? key, params);
    },
    /**
     * Un texte et, s'il existe, sa version « lecture facile » (FALC).
     * À afficher avec <Ez> : le mode choisi par la personne décide lequel se voit.
     */
    ez(key: TextPath, params?: Record<string, Param>) {
      const easy = EASY[locale][key];
      return { text: format(lookup(dict, key) ?? key, params), easy: easy ? format(easy, params) : undefined };
    },
    /** Traduit un message d'action serveur. */
    msg(m: Msg | undefined | null) {
      if (!m) return "";
      if (typeof m === "string") return format(lookup(dict, m) ?? m);
      return format(lookup(dict, m.k) ?? m.k, m.p);
    },
    day: (d: Date) => dayFmt.format(d),
    short: (d: Date) => shortFmt.format(d),
    dateTime: (d: Date) => timeFmt.format(d),
    equipment,
    /** Durée lisible : « 3 jours », « 5 heures » (au moins une heure). */
    duration(ms: number) {
      const hours = Math.max(1, Math.floor(ms / 3_600_000));
      return hours < 24 ? hoursFmt.format(hours) : daysFmt.format(Math.floor(hours / 24));
    },
    /** Heure locale dans un fuseau donné, et nom du fuseau dans la langue de la page. */
    localTime(d: Date, timeZone: string) {
      const parts = new Intl.DateTimeFormat(tag, { timeStyle: "short", timeZone }).format(d);
      const zone =
        new Intl.DateTimeFormat(tag, { timeZone, timeZoneName: "longGeneric" })
          .formatToParts(d)
          .find((p) => p.type === "timeZoneName")?.value ?? timeZone;
      return { time: parts, zone };
    },
    list: (items: string[]) => (items.length ? listFmt.format(items.map(equipment)) : dict.common.none),
  };
}

export type Translator = ReturnType<typeof createTranslator>;
