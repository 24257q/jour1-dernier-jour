"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/session";
import { requireUser } from "@/lib/dal";
import { resetDemoData } from "@/lib/demo-data";
import {
  ACTIVATION_DAYS,
  LOCK_MINUTES,
  MAX_FAILED_LOGINS,
  PASSWORD_MIN_LENGTH,
  hashPassword,
  newActivationToken,
  verifyPassword,
} from "@/lib/password";

export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  success?: string;
  email?: string;
};

/** Comparaison en temps constant avec DEMO_PASSWORD (si elle est définie). */
function isDemoPassword(password: string) {
  const demo = process.env.DEMO_PASSWORD;
  if (!demo || demo.length < 10) return false;
  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(demo).digest();
  return timingSafeEqual(a, b);
}

const GENERIC_ERROR = "E-mail ou mot de passe incorrect.";

/**
 * Connexion par e-mail et mot de passe. Le message d'erreur est le même que
 * le compte existe ou non (on ne révèle pas quels e-mails sont inscrits).
 * Après 5 échecs, le compte est verrouillé 15 minutes.
 */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return {
      email,
      error: "Saisissez votre e-mail et votre mot de passe.",
      fieldErrors: {
        email: email ? undefined : ["Saisissez votre adresse e-mail."],
        password: password ? undefined : ["Saisissez votre mot de passe."],
      },
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      role: true,
      status: true,
      passwordHash: true,
      activationToken: true,
      failedLogins: true,
      lockedUntil: true,
    },
  });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return {
      email,
      error: `Trop d'essais. Ce compte est verrouillé pendant ${LOCK_MINUTES} minutes : réessayez plus tard.`,
    };
  }

  // La vérification est faite même sans compte, pour un temps de réponse égal.
  let valid = await verifyPassword(password, user?.passwordHash);

  // Comptes créés avant l'arrivée des mots de passe (ni mot de passe, ni lien
  // d'activation en cours) : ils acceptent le mot de passe de démonstration,
  // qui est alors enregistré haché. Ne dépend plus d'une étape du déploiement.
  if (!valid && user && !user.passwordHash && !user.activationToken && isDemoPassword(password)) {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
    valid = true;
  }

  if (!user || !valid) {
    if (user) {
      const failed = user.failedLogins + 1;
      await prisma.user.update({
        where: { id: user.id },
        data:
          failed >= MAX_FAILED_LOGINS
            ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
            : { failedLogins: failed },
      });
    }
    return { email, error: GENERIC_ERROR };
  }

  if (user.status === "CLOSED" || user.status === "DELETED") {
    return { email, error: "Ce compte est fermé : il ne donne plus accès à l'application." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLogins: 0, lockedUntil: null },
  });
  await createSession({ userId: user.id, role: user.role });
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Au moins ${PASSWORD_MIN_LENGTH} caractères.`)
      .max(200, "200 caractères au maximum."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Les deux mots de passe ne sont pas identiques.",
  });

/**
 * Activation du compte : le nouveau collaborateur choisit son mot de passe
 * grâce au lien transmis par les RH. Le lien ne sert qu'une fois.
 */
export async function activateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: "Le mot de passe n'est pas valide.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const user = await prisma.user.findUnique({
    where: { activationToken: token },
    select: { id: true, role: true, status: true, activationExpires: true, onboardingSteps: true },
  });
  if (!user || !user.activationExpires || user.activationExpires < new Date() || user.status === "CLOSED" || user.status === "DELETED") {
    return { error: "Ce lien n'est plus valable. Demandez un nouveau lien aux ressources humaines." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      activationToken: null,
      activationExpires: null,
      failedLogins: 0,
      lockedUntil: null,
      // La première connexion est la première étape de l'accueil.
      onboardingSteps: user.onboardingSteps.includes("login") ? undefined : { push: "login" },
    },
  });
  await createSession({ userId: user.id, role: user.role });
  redirect(user.role === "EMPLOYEE" ? "/onboarding" : "/dashboard");
}

/** Changement de mot de passe depuis « Mon compte ». */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireUser();
  const current = String(formData.get("current") ?? "");
  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: "Le nouveau mot de passe n'est pas valide.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(current, user?.passwordHash))) {
    return { error: "Le mot de passe actuel est incorrect.", fieldErrors: { current: ["Le mot de passe actuel est incorrect."] } };
  }
  await prisma.user.update({
    where: { id: session.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });
  return { success: "Mot de passe modifié." };
}

/**
 * Nouveau lien d'activation (Admin) : sert aussi de réinitialisation quand
 * un collaborateur a oublié son mot de passe. L'ancien mot de passe reste
 * valable jusqu'à ce que le lien soit utilisé.
 */
export async function issueActivationLink(formData: FormData) {
  await requireUser(["ADMIN"]);
  const userId = String(formData.get("userId") ?? "");
  await prisma.user.updateMany({
    where: { id: userId, status: { in: ["ACTIVE", "CLOSURE_SCHEDULED"] } },
    data: {
      activationToken: newActivationToken(),
      activationExpires: new Date(Date.now() + ACTIVATION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  revalidatePath("/comptes");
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
