import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import { currentStage, holderOf, timing, type Stage } from "@/lib/handoff";

/** Ce qu'il faut charger d'une demande pour savoir qui a la main. */
export const HANDOFF_INCLUDE = {
  reviewer: { select: { id: true, name: true, role: true, timeZone: true } },
  createdUser: { select: { id: true, name: true, role: true, timeZone: true, passwordHash: true } },
  requester: { select: { id: true, name: true } },
  events: {
    where: { toStatus: "PAUSED" },
    orderBy: { createdAt: "desc" },
    take: 1,
    select: { actor: { select: { id: true, name: true, role: true, timeZone: true } } },
  },
} satisfies Prisma.AccountRequestInclude;

type RequestWithHandoff = Prisma.AccountRequestGetPayload<{ include: typeof HANDOFF_INCLUDE }>;

type Member = { id: string; name: string; role: Role; timeZone: string };

export type Handoff = {
  stage: Stage;
  role: Role;
  /** Les personnes qui ont la main (une seule, ou toute l'équipe). */
  people: Member[];
  /** Vrai si c'est toute une équipe, faute de personne désignée. */
  team: boolean;
  since: Date;
  dueAt: Date;
  overdue: boolean;
  lateDays: number;
  nudgeLevel: number;
  nudgedAt: Date | null;
  /** La personne connectée fait-elle partie de ceux qui ont la main ? */
  mine: boolean;
};

/** Membres actifs de chaque rôle, pour les étapes confiées à une équipe. */
export async function loadTeams(): Promise<Partial<Record<Role, Member[]>>> {
  const users = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "IT"] }, status: "ACTIVE" },
    select: { id: true, name: true, role: true, timeZone: true },
    orderBy: { name: "asc" },
  });
  return {
    ADMIN: users.filter((u) => u.role === "ADMIN"),
    IT: users.filter((u) => u.role === "IT"),
  };
}

/** Qui a la main sur cette demande, depuis quand, et est-ce en retard ? */
export function handoffOf(
  request: RequestWithHandoff,
  teams: Partial<Record<Role, Member[]>>,
  viewerId: string,
  now = new Date(),
): Handoff | null {
  const activated = Boolean(request.createdUser?.passwordHash);
  const stage = currentStage(request.status, activated);
  if (!stage) return null;

  const pausedBy = request.events[0]?.actor ?? null;
  const holder = holderOf(stage, {
    reviewer: request.reviewer,
    pausedBy,
    employeeId: request.createdUser?.id,
  });

  const named = [request.reviewer, pausedBy, request.createdUser].find((p) => p && p.id === holder.userId);
  const people: Member[] = named
    ? [{ id: named.id, name: named.name, role: named.role, timeZone: named.timeZone }]
    : (teams[holder.role] ?? []);

  return {
    stage,
    role: holder.role,
    people,
    team: !named,
    since: request.stageSince,
    ...timing(stage, request.stageSince, now),
    nudgeLevel: request.nudgeLevel,
    nudgedAt: request.nudgedAt,
    mine: people.some((p) => p.id === viewerId),
  };
}
