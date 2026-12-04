import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";
import type { Role } from "@/generated/prisma/enums";

/**
 * Couche d'accès aux données (DAL) : toute page ou action protégée passe par
 * ici. La session est vérifiée ET l'utilisateur relu en base, pour qu'un
 * compte fermé ou supprimé perde l'accès immédiatement.
 */

export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, status: true, timeZone: true },
  });

  if (!user || user.status === "CLOSED" || user.status === "DELETED") {
    return null;
  }
  return user;
});

/** Exige un utilisateur connecté, éventuellement avec un des rôles donnés. */
export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    // Session encore présente mais compte fermé : on l'explique sur /login.
    redirect((await readSession()) ? "/login?ferme=1" : "/login");
  }
  if (roles && !roles.includes(user.role)) redirect("/dashboard?refus=1");
  return user;
}
