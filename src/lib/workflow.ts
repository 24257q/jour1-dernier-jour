import type { RequestStatus, Role } from "../generated/prisma/enums";

/**
 * Machine à états d'une demande de compte : qui peut faire quoi, et quand.
 * Toute la logique métier est ici, testée dans workflow.test.ts ; les pages
 * et les actions serveur ne font que l'appliquer.
 */

export type RequestAction = "START_REVIEW" | "APPROVE" | "REJECT" | "PAUSE" | "RESUME";

type Rule = { from: RequestStatus[]; roles: Role[]; to: RequestStatus };

const RULES: Record<RequestAction, Rule> = {
  START_REVIEW: { from: ["SUBMITTED"], roles: ["ADMIN"], to: "IN_REVIEW" },
  APPROVE: { from: ["IN_REVIEW"], roles: ["ADMIN"], to: "APPROVED" },
  REJECT: { from: ["IN_REVIEW"], roles: ["ADMIN"], to: "REJECTED" },
  PAUSE: { from: ["SUBMITTED", "IN_REVIEW"], roles: ["ADMIN", "IT"], to: "PAUSED" },
  RESUME: { from: ["PAUSED"], roles: ["ADMIN", "IT"], to: "IN_REVIEW" },
};

/** Ordre d'affichage des boutons. */
const ACTION_ORDER: RequestAction[] = ["START_REVIEW", "APPROVE", "REJECT", "PAUSE", "RESUME"];

export function canPerform(action: RequestAction, status: RequestStatus, role: Role) {
  const rule = RULES[action];
  return rule.from.includes(status) && rule.roles.includes(role);
}

export function availableActions(status: RequestStatus, role: Role): RequestAction[] {
  return ACTION_ORDER.filter((action) => canPerform(action, status, role));
}

export function nextStatus(action: RequestAction): RequestStatus {
  return RULES[action].to;
}

/** Actions qui exigent un motif écrit (pour la traçabilité). */
export const ACTIONS_REQUIRING_NOTE: RequestAction[] = ["REJECT", "PAUSE"];

/** Étapes affichées dans la barre de progression du suivi (libellés : dictionnaires). */
export const PROGRESS_STEPS: RequestStatus[] = ["SUBMITTED", "IN_REVIEW", "APPROVED"];
