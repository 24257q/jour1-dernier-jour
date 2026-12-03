import type { ClosureStatus, RetentionPolicy } from "../generated/prisma/enums";

/**
 * Règles du départ d'un collaborateur (élément 4 du défi, esprit RGPD) :
 * fermeture planifiée, conservation limitée dans le temps, rappels avant
 * chaque échéance, puis suppression définitive. Logique pure, testée dans
 * lifecycle.test.ts.
 */

const DAY = 24 * 60 * 60 * 1000;

/** Durée de conservation des données après la fermeture, en jours. */
export const RETENTION_DAYS: Record<RetentionPolicy, number> = {
  STANDARD: 30,
  LONG: 90,
};

/** Rappel envoyé avant la fermeture du compte. */
export const CLOSE_REMINDER_DAYS = 3;
/** Rappel envoyé avant la suppression définitive des données. */
export const DELETE_REMINDER_DAYS = 7;

export function computeDeadlines(closeAt: Date, retention: RetentionPolicy) {
  const deleteAt = new Date(closeAt.getTime() + RETENTION_DAYS[retention] * DAY);
  // La boîte mail reste surveillée (réponse automatique, transfert au
  // manager) pendant toute la durée de conservation.
  return { deleteAt, mailboxWatchUntil: deleteAt };
}

export type LifecycleStep = "CLOSE_REMINDER" | "CLOSE" | "DELETE_REMINDER" | "DELETE";

type ClosureState = {
  status: ClosureStatus;
  closeAt: Date;
  deleteAt: Date;
  reminderSentAt: Date | null;
  deletionReminderSentAt: Date | null;
};

/** Étapes à exécuter maintenant pour un départ donné (dans l'ordre). */
export function lifecycleSteps(closure: ClosureState, now: Date): LifecycleStep[] {
  const steps: LifecycleStep[] = [];
  const t = now.getTime();

  if (closure.status === "SCHEDULED") {
    if (!closure.reminderSentAt && t >= closure.closeAt.getTime() - CLOSE_REMINDER_DAYS * DAY) {
      steps.push("CLOSE_REMINDER");
    }
    if (t >= closure.closeAt.getTime()) steps.push("CLOSE");
  }

  if (closure.status === "CLOSED") {
    if (t >= closure.deleteAt.getTime()) {
      steps.push("DELETE");
    } else if (
      !closure.deletionReminderSentAt &&
      t >= closure.deleteAt.getTime() - DELETE_REMINDER_DAYS * DAY
    ) {
      steps.push("DELETE_REMINDER");
    }
  }

  return steps;
}
