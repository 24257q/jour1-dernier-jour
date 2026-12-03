"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ACTIVATION_DAYS, newActivationToken } from "@/lib/password";
import { requireUser } from "@/lib/dal";
import { notify } from "@/lib/requests";
import {
  ACTIONS_REQUIRING_NOTE,
  canPerform,
  nextStatus,
  type RequestAction,
} from "@/lib/workflow";
import { REQUEST_STATUS_INFO } from "@/components/status-badge";
import { EQUIPMENT_OPTIONS } from "@/lib/equipment";

// ---------------------------------------------------------------------------
// Création d'une demande (RH)
// ---------------------------------------------------------------------------

const RequestSchema = z.object({
  fullName: z.string().trim().min(2, "Indiquez le nom complet (2 caractères minimum)."),
  email: z.email("Indiquez une adresse e-mail valide.").trim().toLowerCase(),
  jobTitle: z.string().trim().min(2, "Indiquez le poste."),
  department: z.string().trim().min(2, "Indiquez le service."),
  startDate: z.iso.date("Indiquez une date d'arrivée valide."),
  managerId: z.string().min(1, "Choisissez le manager."),
  equipment: z.array(z.enum(EQUIPMENT_OPTIONS)),
  comment: z.string().trim().max(1000, "1000 caractères maximum.").optional(),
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
      message: "Le formulaire contient des erreurs.",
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
      errors: { email: ["Un compte existe déjà avec cette adresse."] },
      message: "Le formulaire contient des erreurs.",
      values: { ...raw, comment: raw.comment ?? "" },
    };
  }
  if (!manager) {
    return {
      errors: { managerId: ["Ce manager n'existe pas."] },
      message: "Le formulaire contient des erreurs.",
      values: { ...raw, comment: raw.comment ?? "" },
    };
  }

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.accountRequest.create({
      data: {
        fullName: data.fullName,
        email: data.email,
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
      title: "Nouvelle demande de compte",
      body: `${user.name} demande un compte pour ${data.fullName} (${data.jobTitle}).`,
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
  if (!request) return { error: "Demande introuvable." };

  if (!canPerform(action, request.status, user.role)) {
    return { error: "Cette action n'est pas possible dans l'état actuel de la demande." };
  }
  if (ACTIONS_REQUIRING_NOTE.includes(action) && note.length < 3) {
    return { error: "Indiquez le motif (3 caractères minimum)." };
  }

  const to = nextStatus(action);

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

        const startDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(
          request.startDate,
        );
        const equipment = request.equipment.length
          ? request.equipment.join(", ")
          : "aucun matériel demandé";

        // Récapitulatif d'activation envoyé aux personnes concernées.
        await notify(tx, stakeholders, {
          title: `Compte créé : ${request.fullName}`,
          body: `Identifiant : ${request.email}. Accès : espace collaborateur, service ${request.department}. Matériel : ${equipment}. Arrivée le ${startDate}. Le lien d'activation est sur la page de la demande.`,
          link,
        });
        await notify(tx, [employee.id], {
          title: "Bienvenue ! Votre compte est actif",
          body: `Identifiant : ${request.email}. Prochaine étape : suivez votre parcours d'accueil. Arrivée prévue le ${startDate}.`,
          link: "/onboarding",
        });
      } else {
        const label = REQUEST_STATUS_INFO[to].label.toLowerCase();
        await notify(tx, stakeholders, {
          title: `Demande ${label} : ${request.fullName}`,
          body: note
            ? `${user.name} : « ${note} »`
            : `${user.name} a fait passer la demande à l'état « ${label} ».`,
          link,
        });
      }
    });
  } catch (e) {
    if (e instanceof Error && e.message === "CONFLICT") {
      return { error: "La demande a été modifiée par quelqu'un d'autre. La page a été mise à jour." };
    }
    if (e instanceof Error && "code" in e && e.code === "P2002") {
      return { error: "Un compte existe déjà avec cette adresse e-mail." };
    }
    throw e;
  }

  revalidatePath("/", "layout");
  return {};
}
