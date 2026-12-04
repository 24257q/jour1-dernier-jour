import type { RequestStatus, Role } from "../generated/prisma/enums";

/**
 * « Qui a la main ? » : à chaque instant, un dossier ouvert attend une
 * personne précise, pour une action précise, avec un délai. Passé ce délai,
 * l'application relance la personne, puis alerte les autres acteurs.
 * C'est la réponse au problème posé par FläktGroup : « il est vite arrivé
 * qu'une étape soit oubliée ». Logique pure, testée dans handoff.test.ts.
 */

const DAY = 24 * 60 * 60 * 1000;

/** L'action attendue en ce moment sur un dossier. */
export type Stage = "TAKE_CHARGE" | "DECIDE" | "UNPAUSE" | "ACTIVATE";

/** Délai prévu pour chaque action, en jours. */
export const STAGE_DAYS: Record<Stage, number> = {
  TAKE_CHARGE: 1, // prendre en charge une demande envoyée
  DECIDE: 2, // valider ou refuser
  UNPAUSE: 7, // matériel ou budget en attente
  ACTIVATE: 3, // le nouvel arrivant choisit son mot de passe
};

/** Niveau de relance déjà atteint : 0 aucune, 1 relancé, 2 alerte envoyée. */
export type NudgeLevel = 0 | 1 | 2;
export type Nudge = "REMIND" | "ESCALATE";

/** L'action attendue, ou null si le dossier n'attend plus personne. */
export function currentStage(status: RequestStatus, activated: boolean): Stage | null {
  switch (status) {
    case "SUBMITTED":
      return "TAKE_CHARGE";
    case "IN_REVIEW":
      return "DECIDE";
    case "PAUSED":
      return "UNPAUSE";
    case "APPROVED":
      return activated ? null : "ACTIVATE";
    case "REJECTED":
      return null;
  }
}

type Person = { id: string; role: Role };

/**
 * Qui a la main : une personne nommée quand on la connaît, sinon toute
 * l'équipe du rôle concerné (userId null).
 */
export function holderOf(
  stage: Stage,
  ctx: { reviewer?: Person | null; pausedBy?: Person | null; employeeId?: string | null },
): { role: Role; userId: string | null } {
  switch (stage) {
    case "TAKE_CHARGE":
      return { role: "ADMIN", userId: null };
    case "DECIDE":
      return { role: "ADMIN", userId: ctx.reviewer?.id ?? null };
    case "UNPAUSE":
      // Celui qui a mis en pause sait ce qu'il attend (matériel, budget).
      return ctx.pausedBy ? { role: ctx.pausedBy.role, userId: ctx.pausedBy.id } : { role: "IT", userId: null };
    case "ACTIVATE":
      return { role: "EMPLOYEE", userId: ctx.employeeId ?? null };
  }
}

/** Échéance de l'action et retard éventuel. */
export function timing(stage: Stage, since: Date, now: Date) {
  const dueAt = new Date(since.getTime() + STAGE_DAYS[stage] * DAY);
  const overdueMs = now.getTime() - dueAt.getTime();
  return {
    dueAt,
    overdue: overdueMs > 0,
    /** Jours de retard, arrondis au jour supérieur (0 si dans les délais). */
    lateDays: overdueMs > 0 ? Math.ceil(overdueMs / DAY) : 0,
  };
}

/**
 * Relance à envoyer maintenant :
 * - délai dépassé → on relance la personne qui a la main ;
 * - délai dépassé deux fois → on alerte aussi les autres acteurs.
 * Chaque niveau n'est envoyé qu'une fois par étape.
 */
export function nudgeDue(stage: Stage, since: Date, level: number, now: Date): Nudge | null {
  const elapsed = now.getTime() - since.getTime();
  const limit = STAGE_DAYS[stage] * DAY;
  if (elapsed > 2 * limit && level < 2) return "ESCALATE";
  if (elapsed > limit && level < 1) return "REMIND";
  return null;
}

export function levelAfter(nudge: Nudge): NudgeLevel {
  return nudge === "ESCALATE" ? 2 : 1;
}

/**
 * Destinataires d'une relance : des personnes, et des rôles entiers.
 * Le nouvel arrivant ne peut pas encore se connecter : pour l'activation,
 * on relance les RH qui lui ont transmis le lien.
 */
export function nudgeRecipients(
  stage: Stage,
  nudge: Nudge,
  ctx: { holder: { role: Role; userId: string | null }; requesterId: string; managerId: string },
): { users: string[]; roles: Role[] } {
  const users: string[] = [];
  const roles: Role[] = [];
  if (stage === "ACTIVATE") users.push(ctx.requesterId);
  else if (ctx.holder.userId) users.push(ctx.holder.userId);
  else roles.push(ctx.holder.role);

  if (nudge === "ESCALATE") {
    users.push(ctx.requesterId, ctx.managerId);
    if (!roles.includes("ADMIN")) roles.push("ADMIN");
  }
  return { users: [...new Set(users)], roles };
}
