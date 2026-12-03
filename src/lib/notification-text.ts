import type { Param, Translator } from "@/i18n/translate";

type StoredNotification = { kind: string | null; params: unknown; title: string; body: string };

/**
 * Texte d'une notification dans la langue de celui qui la lit.
 * Les nouvelles notifications sont stockées sous forme de type + paramètres ;
 * les anciennes, déjà rédigées, sont affichées telles quelles.
 */
export function notificationText(n: StoredNotification, i18n: Translator) {
  const entry = n.kind ? (i18n.dict.notif as Record<string, { title: string; body: string }>)[n.kind] : undefined;
  if (!entry) return { title: n.title, body: n.body };
  const params = (n.params && typeof n.params === "object" ? n.params : {}) as Record<string, Param>;
  return { title: i18n.format(entry.title, params), body: i18n.format(entry.body, params) };
}
