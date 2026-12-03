"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { notify } from "@/lib/requests";
import { computeDeadlines } from "@/lib/lifecycle";
import { runLifecycle } from "@/lib/lifecycle-runner";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

// ---------------------------------------------------------------------------
// Onboarding : cocher / décocher une étape (collaborateur)
// ---------------------------------------------------------------------------

export async function toggleOnboardingStep(formData: FormData) {
  const user = await requireUser(["EMPLOYEE"]);
  const step = String(formData.get("step") ?? "");
  const total = Number(formData.get("total") ?? 0);

  const current = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { onboardingSteps: true, onboardingCompletedAt: true, managerId: true },
  });
  const done = current.onboardingSteps.includes(step)
    ? current.onboardingSteps.filter((s) => s !== step)
    : [...current.onboardingSteps, step];
  const finished = total > 0 && done.length >= total;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        onboardingSteps: done,
        onboardingCompletedAt: finished ? (current.onboardingCompletedAt ?? new Date()) : null,
      },
    });
    if (finished && !current.onboardingCompletedAt) {
      await notify(tx, [current.managerId], {
        title: `Accueil terminé : ${user.name}`,
        body: `${user.name} a terminé toutes les étapes de son parcours d'accueil.`,
      });
    }
  });

  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Départ : planifier / annuler (RH, Admin)
// ---------------------------------------------------------------------------

const DepartureSchema = z.object({
  userId: z.string().min(1, "Choisissez le collaborateur."),
  closeAt: z.iso.date("Indiquez une date de fermeture valide."),
  retention: z.enum(["STANDARD", "LONG"], "Choisissez une durée de conservation."),
  reason: z.string().trim().max(500, "500 caractères maximum.").optional(),
});

export type DepartureFormState = {
  errors?: Partial<Record<keyof z.infer<typeof DepartureSchema>, string[]>>;
  message?: string;
  success?: string;
};

export async function scheduleDeparture(
  _prev: DepartureFormState,
  formData: FormData,
): Promise<DepartureFormState> {
  const actor = await requireUser(["HR", "ADMIN"]);

  const parsed = DepartureSchema.safeParse({
    userId: String(formData.get("userId") ?? ""),
    closeAt: String(formData.get("closeAt") ?? ""),
    retention: String(formData.get("retention") ?? ""),
    reason: String(formData.get("reason") ?? "") || undefined,
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, message: "Le formulaire contient des erreurs." };
  }
  const data = parsed.data;

  // Date à minuit (heure de Paris approchée par UTC), pas dans le passé.
  const closeAt = new Date(`${data.closeAt}T00:00:00Z`);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (closeAt < today) {
    return { errors: { closeAt: ["La date ne peut pas être dans le passé."] }, message: "Le formulaire contient des erreurs." };
  }

  const employee = await prisma.user.findFirst({
    where: { id: data.userId, role: "EMPLOYEE", status: "ACTIVE" },
    select: { id: true, name: true, managerId: true, closure: { select: { status: true } } },
  });
  if (!employee || (employee.closure && employee.closure.status !== "CANCELLED")) {
    return { errors: { userId: ["Ce collaborateur n'est pas disponible pour un départ."] }, message: "Le formulaire contient des erreurs." };
  }

  const { deleteAt, mailboxWatchUntil } = computeDeadlines(closeAt, data.retention);
  const it = await prisma.user.findMany({ where: { role: "IT", status: "ACTIVE" }, select: { id: true } });

  await prisma.$transaction(async (tx) => {
    const fields = {
      closeAt,
      retention: data.retention,
      deleteAt,
      mailboxWatchUntil,
      reason: data.reason ?? null,
      status: "SCHEDULED" as const,
      reminderSentAt: null,
      deletionReminderSentAt: null,
      scheduledById: actor.id,
    };
    // Un départ annulé peut être replanifié : on réutilise la même ligne.
    await tx.closure.upsert({
      where: { userId: employee.id },
      create: { userId: employee.id, ...fields },
      update: fields,
    });
    await tx.user.update({ where: { id: employee.id }, data: { status: "CLOSURE_SCHEDULED" } });
    await notify(tx, [employee.managerId, ...it.map((u) => u.id)], {
      title: `Départ planifié : ${employee.name}`,
      body: `Fermeture du compte le ${dateFormat.format(closeAt)}, suppression des données le ${dateFormat.format(deleteAt)}.`,
      link: "/departs",
    });
    await notify(tx, [employee.id], {
      title: "Votre départ est planifié",
      body: `Votre compte sera fermé le ${dateFormat.format(closeAt)}. Vous recevrez un rappel quelques jours avant.`,
    });
  });

  revalidatePath("/", "layout");
  return { success: `Départ de ${employee.name} planifié pour le ${dateFormat.format(closeAt)}.` };
}

export async function cancelDeparture(formData: FormData) {
  await requireUser(["HR", "ADMIN"]);
  const closureId = String(formData.get("closureId") ?? "");

  await prisma.$transaction(async (tx) => {
    const closure = await tx.closure.findFirst({
      where: { id: closureId, status: "SCHEDULED" },
      include: { user: { select: { name: true, managerId: true } } },
    });
    if (!closure) return;
    await tx.closure.update({ where: { id: closure.id }, data: { status: "CANCELLED" } });
    await tx.user.update({ where: { id: closure.userId }, data: { status: "ACTIVE" } });
    await notify(tx, [closure.user.managerId, closure.userId], {
      title: `Départ annulé : ${closure.user.name}`,
      body: "Le compte reste actif.",
      link: "/departs",
    });
  });

  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Exécuter les échéances maintenant (Admin, utile pour la démonstration)
// ---------------------------------------------------------------------------

export type RunState = { report?: { name: string; step: string }[] };

export async function runLifecycleNow(): Promise<RunState> {
  await requireUser(["ADMIN"]);
  const report = await runLifecycle();
  revalidatePath("/", "layout");
  return { report };
}
