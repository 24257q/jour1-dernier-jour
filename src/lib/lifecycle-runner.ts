import "server-only";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/requests";
import { lifecycleSteps, type LifecycleStep } from "@/lib/lifecycle";

/**
 * Exécute les échéances de départ dues à la date `now` : rappels, fermeture,
 * suppression. Appelé chaque jour par Vercel Cron, ou à la demande par un
 * administrateur. Idempotent : chaque étape n'est faite qu'une fois.
 */

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

export type LifecycleReport = { name: string; step: LifecycleStep }[];

export async function runLifecycle(now = new Date()): Promise<LifecycleReport> {
  const closures = await prisma.closure.findMany({
    where: { status: { in: ["SCHEDULED", "CLOSED"] } },
    include: { user: { select: { id: true, name: true, managerId: true } } },
  });

  const [itUsers, hrUsers] = await Promise.all([
    prisma.user.findMany({ where: { role: "IT", status: "ACTIVE" }, select: { id: true } }),
    prisma.user.findMany({ where: { role: "HR", status: "ACTIVE" }, select: { id: true } }),
  ]);
  const it = itUsers.map((u) => u.id);
  const hr = hrUsers.map((u) => u.id);

  const report: LifecycleReport = [];

  for (const closure of closures) {
    const steps = lifecycleSteps(closure, now);
    const name = closure.user.name;
    const link = "/departs";

    for (const step of steps) {
      await prisma.$transaction(async (tx) => {
        switch (step) {
          case "CLOSE_REMINDER":
            await tx.closure.update({ where: { id: closure.id }, data: { reminderSentAt: now } });
            await notify(tx, [...it, closure.user.managerId], {
              title: `Rappel : fermeture du compte de ${name}`,
              body: `Le compte sera fermé le ${dateFormat.format(closure.closeAt)}. Pensez à récupérer le matériel et à transférer les dossiers.`,
              link,
            });
            await notify(tx, [closure.userId], {
              title: "Votre compte va bientôt être fermé",
              body: `Fermeture le ${dateFormat.format(closure.closeAt)}. Sauvegardez vos documents personnels avant cette date.`,
            });
            break;

          case "CLOSE":
            await tx.closure.update({ where: { id: closure.id }, data: { status: "CLOSED" } });
            await tx.user.update({ where: { id: closure.userId }, data: { status: "CLOSED" } });
            await notify(tx, [...it, ...hr, closure.user.managerId], {
              title: `Compte fermé : ${name}`,
              body: `L'accès est coupé. La boîte mail reste surveillée jusqu'au ${dateFormat.format(closure.mailboxWatchUntil)}, puis les données seront supprimées le ${dateFormat.format(closure.deleteAt)}.`,
              link,
            });
            break;

          case "DELETE_REMINDER":
            await tx.closure.update({ where: { id: closure.id }, data: { deletionReminderSentAt: now } });
            await notify(tx, [...it, ...hr, closure.user.managerId], {
              title: `Suppression prochaine des données de ${name}`,
              body: `Les données seront définitivement supprimées le ${dateFormat.format(closure.deleteAt)}. Dernière chance pour récupérer un document utile.`,
              link,
            });
            break;

          case "DELETE":
            await anonymizeUser(tx, closure.userId);
            await tx.closure.update({
              where: { id: closure.id },
              data: { status: "DELETED", reason: null },
            });
            await notify(tx, [...it, ...hr, closure.user.managerId], {
              title: "Données supprimées",
              // Volontairement sans le nom : il vient d'être effacé.
              body: `Les données personnelles du compte fermé le ${dateFormat.format(closure.closeAt)} ont été supprimées, conformément à la durée de conservation choisie.`,
              link,
            });
            break;
        }
      });
      report.push({ name, step });
    }
  }

  return report;
}

/**
 * Suppression RGPD : les données personnelles sont effacées, mais la trace
 * anonyme du processus (dates, statuts) est gardée pour l'historique.
 */
async function anonymizeUser(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  userId: string,
) {
  const anonymous = { name: "Compte supprimé", email: `supprime-${userId}@anonyme.invalid` };
  await tx.notification.deleteMany({ where: { userId } });
  await tx.user.update({
    where: { id: userId },
    data: {
      ...anonymous,
      status: "DELETED",
      jobTitle: null,
      department: null,
      onboardingSteps: [],
    },
  });
  await tx.accountRequest.updateMany({
    where: { createdUserId: userId },
    data: { fullName: anonymous.name, email: anonymous.email, comment: null },
  });
}
