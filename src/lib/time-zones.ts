/**
 * Fuseaux proposés dans « Mon compte » : les pays où travaillent les équipes
 * (FläktGroup est présent en Europe, au Moyen-Orient, en Afrique, en Asie et
 * en Amérique). Toute valeur hors de cette liste est refusée.
 */
export const TIME_ZONES = [
  "Europe/Paris",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Stockholm",
  "Europe/Helsinki",
  "Europe/Madrid",
  "Europe/Warsaw",
  "Europe/Istanbul",
  "Africa/Casablanca",
  "Africa/Nouakchott",
  "Africa/Cairo",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Singapore",
  "America/New_York",
  "America/Toronto",
  "America/Sao_Paulo",
  "Australia/Sydney",
] as const;

export function isTimeZone(value: string): value is (typeof TIME_ZONES)[number] {
  return (TIME_ZONES as readonly string[]).includes(value);
}
