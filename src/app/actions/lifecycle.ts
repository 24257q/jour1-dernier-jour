"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { notify } from "@/lib/requests";
import { computeDeadlines } from "@/lib/lifecycle";
import { runLifecycle } from "@/lib/lifecycle-runner";
import type { Msg } from "@/i18n/translate";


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
      await notify(tx, [current.managerId], { kind: "onboardingDone", params: { name: user.name } });
    }
  });

  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Départ : planifier / annuler (RH, Admin)
// ---------------------------------------------------------------------------

const DepartureSchema = z.object({
  userId: z.string().min(1, "errors.employee"),
  closeAt: z.iso.date("errors.closeAt"),
  retention: z.enum(["STANDARD", "LONG"], "errors.retentionChoice"),
  reason: z.string().trim().max(200, "errors.reasonMax").optional(),
});

export type DepartureFormState = {
  errors?: Partial<Record<keyof z.infer<typeof DepartureSchema>, string[]>>;
  message?: string;
  success?: Msg;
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
    return { errors: z.flattenError(parsed.error).fieldErrors, message: "common.errorsTitle" };
  }
  const data = parsed.data;

  // Date à minuit (heure de Paris approchée par UTC), pas dans le passé.
  const closeAt = new Date(`${data.closeAt}T00:00:00Z`);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (closeAt < today) {
    return { errors: { closeAt: ["errors.closePast"] }, message: "common.errorsTitle" };
  }

  const employee = await prisma.user.findFirst({
    where: { id: data.userId, role: "EMPLOYEE", status: "ACTIVE" },
    select: { id: true, name: true, managerId: true, closure: { select: { status: true } } },
  });
  if (!employee || (employee.closure && employee.closure.status !== "CANCELLED")) {
    return { errors: { userId: ["errors.employeeUnavailable"] }, message: "common.errorsTitle" };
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
      kind: "departureScheduled",
      params: { name: employee.name, closeAt: closeAt.toISOString(), deleteAt: deleteAt.toISOString() },
      link: "/departs",
    });
    await notify(tx, [employee.id], {
      kind: "myDeparture",
      params: { closeAt: closeAt.toISOString() },
    });
  });

  revalidatePath("/", "layout");
  return { success: { k: "errors.departurePlanned", p: { name: employee.name, date: closeAt.toISOString() } } };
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
      kind: "departureCancelled",
      params: { name: closure.user.name },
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
