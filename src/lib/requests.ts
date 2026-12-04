import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import type { Dict } from "@/i18n/dictionaries/fr";

/** Qui peut voir quelles demandes : filtre appliqué à chaque lecture. */
export function requestVisibility(user: { id: string; role: Role }): Prisma.AccountRequestWhereInput {
  switch (user.role) {
    case "ADMIN":
    case "IT":
    case "HR":
      return {};
    case "MANAGER":
      return { managerId: user.id };
    case "EMPLOYEE":
      return { createdUserId: user.id };
  }
}

export async function getVisibleRequest(id: string, user: { id: string; role: Role }) {
  return prisma.accountRequest.findFirst({
    where: { id, ...requestVisibility(user) },
    include: {
      requester: { select: { name: true } },
      manager: { select: { name: true } },
      reviewer: { select: { name: true } },
      createdUser: {
        select: {
          id: true,
          email: true,
          passwordHash: true,
          activationToken: true,
          activationExpires: true,
          activationEmailTo: true,
          activationEmailSentAt: true,
          activationEmailError: true,
        },
      },
      events: {
        orderBy: { createdAt: "asc" },
        include: { actor: { select: { name: true, role: true } } },
      },
    },
  });
}

export type NotificationKind = keyof Dict["notif"];

/** Crée une notification in-app pour chaque destinataire (sans doublon). */
export async function notify(
  tx: Prisma.TransactionClient,
  userIds: (string | null | undefined)[],
  notification: { kind: NotificationKind; params?: Record<string, string | string[]>; link?: string },
) {
  const unique = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return;
  // Seuls le type et les paramètres sont enregistrés : le texte est traduit
  // à l'affichage, dans la langue de la personne qui lit.
  await tx.notification.createMany({
    data: unique.map((userId) => ({
      userId,
      kind: notification.kind,
      params: notification.params ?? {},
      link: notification.link,
    })),
  });
}
