"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { requireUser } from "@/lib/dal";
import { resetDemoData } from "@/lib/demo-data";

/**
 * Connexion de démonstration : on choisit un compte existant par son rôle.
 * Pas de mot de passe, pour que le jury puisse tester chaque rôle en un clic.
 */
export async function loginAs(formData: FormData) {
  const userId = formData.get("userId");
  if (typeof userId !== "string") redirect("/login?erreur=1");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!user || user.status === "CLOSED" || user.status === "DELETED") {
    redirect("/login?erreur=1");
  }

  await createSession({ userId: user.id, role: user.role });
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

/** Crée les données de démo, uniquement si la base ne contient aucun compte. */
export async function initDemoData() {
  const count = await prisma.user.count();
  if (count === 0) await resetDemoData(prisma);
  redirect("/login");
}

/**
 * Remet la démonstration à zéro (Admin uniquement) : utile avant de présenter
 * l'application au jury. La session est fermée car les comptes sont recréés.
 */
export async function resetDemo(formData: FormData) {
  await requireUser(["ADMIN"]);
  if (formData.get("confirm") !== "on") redirect("/dashboard?reset=confirm");
  await resetDemoData(prisma);
  await deleteSession();
  redirect("/login");
}
