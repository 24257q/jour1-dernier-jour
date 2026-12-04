import type { Param, Translator } from "@/i18n/translate";
import type { TextPath } from "@/i18n/easy";

type StoredNotification = { kind: string | null; params: unknown; title: string; body: string };

/**
 * Texte d'une notification dans la langue de celui qui la lit.
 * Les nouvelles notifications sont stockées sous forme de type + paramètres ;
 * les anciennes, déjà rédigées, sont affichées telles quelles.
 */
export function notificationText(n: StoredNotification, i18n: Translator) {
  const entry = n.kind ? (i18n.dict.notif as Record<string, { title: string; body: string }>)[n.kind] : undefined;
  if (!entry) return { title: n.title, body: n.body, easyBody: undefined };
  const params = (n.params && typeof n.params === "object" ? n.params : {}) as Record<string, Param>;
  // Version « lecture facile » du message, si elle existe (notifications du collaborateur).
  const easy = i18n.ez(`notif.${n.kind}.body` as TextPath, params).easy;
  return { title: i18n.format(entry.title, params), body: i18n.format(entry.body, params), easyBody: easy };
}
