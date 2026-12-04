"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ACTIVATION_DAYS, newActivationToken } from "@/lib/password";
import { requireUser } from "@/lib/dal";
import { notify } from "@/lib/requests";
import { deliverActivationLink } from "@/lib/activation-mail";
import {
  ACTIONS_REQUIRING_NOTE,
  canPerform,
  nextStatus,
  type RequestAction,
} from "@/lib/workflow";
import { EQUIPMENT_OPTIONS } from "@/lib/equipment";

// ---------------------------------------------------------------------------
// Création d'une demande (RH)
// ---------------------------------------------------------------------------

const RequestSchema = z.object({
  // Les messages sont des clés de traduction (dictionnaire « errors »).
  fullName: z.string().trim().min(2, "errors.fullName"),
  email: z.email("errors.email").trim().toLowerCase(),
  // Facultative : sinon le lien d'activation part à l'adresse professionnelle.
  personalEmail: z.union([z.literal(""), z.email("errors.personalEmail").trim().toLowerCase()]),
  jobTitle: z.string().trim().min(2, "errors.jobTitle"),
  department: z.string().trim().min(2, "errors.department"),
  startDate: z.iso.date("errors.startDate"),
  managerId: z.string().min(1, "errors.managerId"),
  equipment: z.array(z.enum(EQUIPMENT_OPTIONS)),
  comment: z.string().trim().max(1000, "errors.commentMax").optional(),
});

export type RequestFormState = {
  errors?: Partial<Record<keyof z.infer<typeof RequestSchema>, string[]>>;
  message?: string;
  values?: Record<string, string | string[]>;
};

export async function createRequest(
  _prev: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const user = await requireUser(["HR"]);

  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    personalEmail: String(formData.get("personalEmail") ?? "").trim(),
    jobTitle: String(formData.get("jobTitle") ?? ""),
    department: String(formData.get("department") ?? ""),
    startDate: String(formData.get("startDate") ?? ""),
    managerId: String(formData.get("managerId") ?? ""),
    equipment: formData.getAll("equipment").map(String),
    comment: String(formData.get("comment") ?? "") || undefined,
  };

  const parsed = RequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      message: "common.errorsTitle",
      values: { ...raw, comment: raw.comment ?? "" },
    };
  }
  const data = parsed.data;

  const [existingUser, manager] = await Promise.all([
    prisma.user.findUnique({ where: { email: data.email }, select: { id: true } }),
    prisma.user.findFirst({ where: { id: data.managerId, role: "MANAGER" }, select: { id: true } }),
  ]);
  if (existingUser) {
    return {
      errors: { email: ["errors.emailTaken"] },
      message: "common.errorsTitle",
      values: { ...raw, comment: raw.comment ?? "" },
    };
  }
  if (!manager) {
    return {
      errors: { managerId: ["errors.managerUnknown"] },
      message: "common.errorsTitle",
      values: { ...raw, comment: raw.comment ?? "" },
    };
  }

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.accountRequest.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        personalEmail: data.personalEmail || null,
        jobTitle: data.jobTitle,
        department: data.department,
        startDate: new Date(data.startDate),
        equipment: data.equipment,
        comment: data.comment,
        requesterId: user.id,
        managerId: data.managerId,
        events: { create: { toStatus: "SUBMITTED", actorId: user.id, note: "Demande créée" } },
      },
    });
    const admins = await tx.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
    await notify(tx, [...admins.map((a) => a.id), data.managerId], {
      kind: "requestCreated",
      params: { actor: user.name, name: data.fullName, job: data.jobTitle },
      link: `/demandes/${created.id}`,
    });
    return created;
  });

  revalidatePath("/", "layout");
  redirect(`/demandes/${request.id}?nouvelle=1`);
}

// ---------------------------------------------------------------------------
// Changement d'état (Admin / IT)
// ---------------------------------------------------------------------------

export type TransitionState = { error?: string };

export async function transitionRequest(
  _prev: TransitionState,
  formData: FormData,
): Promise<TransitionState> {
  const user = await requireUser(["ADMIN", "IT"]);
  const requestId = String(formData.get("requestId") ?? "");
  const action = String(formData.get("action") ?? "") as RequestAction;
  const note = String(formData.get("note") ?? "").trim();

  const request = await prisma.accountRequest.findUnique({ where: { id: requestId } });
  if (!request) return { error: "errors.requestMissing" };

  if (!canPerform(action, request.status, user.role)) {
    return { error: "errors.actionImpossible" };
  }
  if (ACTIONS_REQUIRING_NOTE.includes(action) && note.length < 3) {
    return { error: "errors.noteRequired" };
  }

  const to = nextStatus(action);
  let createdUserId: string | null = null;

  try {
    await prisma.$transaction(async (tx) => {
      // Mise à jour conditionnelle : si quelqu'un a changé l'état entre-temps,
      // aucune ligne n'est modifiée et on annule.
      const updated = await tx.accountRequest.updateMany({
        where: { id: request.id, status: request.status },
        data: {
          status: to,
          reviewerId: user.role === "ADMIN" ? user.id : request.reviewerId,
          pauseReason: action === "PAUSE" ? note : action === "RESUME" ? null : request.pauseReason,
          decisionNote: action === "REJECT" ? note : request.decisionNote,
        },
      });
      if (updated.count === 0) throw new Error("CONFLICT");

      await tx.requestEvent.create({
        data: {
          requestId: request.id,
          fromStatus: request.status,
          toStatus: to,
          actorId: user.id,
          note: note || null,
        },
      });

      const link = `/demandes/${request.id}`;
      const stakeholders = [request.requesterId, request.managerId];

      if (action === "APPROVE") {
        // Création du compte du collaborateur.
        const employee = await tx.user.create({
          data: {
            name: request.fullName,
            email: request.email,
            role: "EMPLOYEE",
            department: request.department,
            jobTitle: request.jobTitle,
            managerId: request.managerId,
            // Pas de mot de passe : le collaborateur le choisit via son lien d'activation.
            activationToken: newActivationToken(),
            activationExpires: new Date(Date.now() + ACTIVATION_DAYS * 24 * 60 * 60 * 1000),
          },
        });
        await tx.accountRequest.update({
          where: { id: request.id },
          data: { createdUserId: employee.id },
        });
        createdUserId = employee.id;

        const start = request.startDate.toISOString();

        // Récapitulatif d'activation envoyé aux personnes concernées.
        await notify(tx, stakeholders, {
          kind: "accountCreated",
          params: {
            name: request.fullName,
            email: request.email,
            department: request.department,
            equipment: request.equipment,
            start,
          },
          link,
        });
        await notify(tx, [employee.id], {
          kind: "welcome",
          params: { email: request.email, start },
          link: "/onboarding",
        });
      } else {
        await notify(tx, stakeholders, {
          kind: note ? "requestStatusNote" : "requestStatus",
          params: { status: to, name: request.fullName, actor: user.name, note },
          link,
        });
      }
    });
  } catch (e) {
    if (e instanceof Error && e.message === "CONFLICT") {
      return { error: "errors.conflict" };
    }
    if (e instanceof Error && "code" in e && e.code === "P2002") {
      return { error: "errors.emailTaken" };
    }
    throw e;
  }

  // Le lien d'activation part par e-mail (adresse personnelle si les RH l'ont donnée).
  if (createdUserId) await deliverActivationLink(createdUserId, "welcome", request.personalEmail);

  revalidatePath("/", "layout");
  return {};
}

/** Renvoie par e-mail le lien d'activation encore valable d'un compte (RH, Admin). */
export async function resendActivationEmail(formData: FormData) {
  await requireUser(["HR", "ADMIN"]);
  const userId = String(formData.get("userId") ?? "");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      activationToken: true,
      activationExpires: true,
      originRequest: { select: { personalEmail: true } },
    },
  });
  if (!user?.activationToken || !user.activationExpires || user.activationExpires < new Date()) return;
  await deliverActivationLink(
    userId,
    user.passwordHash ? "reset" : "welcome",
    user.passwordHash ? null : user.originRequest?.personalEmail,
  );
  revalidatePath("/", "layout");
}
