import type { PrismaClient } from "../generated/prisma/client";
import type { RetentionPolicy } from "../generated/prisma/enums";
import { computeDeadlines } from "./lifecycle";
import { addDemoPopulation } from "./demo-population";
import { ACTIVATION_DAYS, hashPassword, newActivationToken } from "./password";

/**
 * Mot de passe commun aux comptes de démonstration. En production il vient
 * de la variable DEMO_PASSWORD (jamais écrit dans le code) ; en local, une
 * valeur par défaut évite toute configuration.
 */
export function demoPassword() {
  const value = process.env.DEMO_PASSWORD;
  if (value && value.length >= 10) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("DEMO_PASSWORD manquante ou trop courte (10 caractères minimum).");
  }
  return "demo-local-2026";
}

/**
 * Données de démonstration : un compte par rôle, des demandes dans
 * différents états (avec leur historique) et un départ planifié.
 * Utilisé par `npm run db:seed` et par le bouton d'initialisation
 * de la page de connexion (uniquement si la base est vide).
 */

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
const inHours = (n: number) => new Date(Date.now() + n * 60 * 60 * 1000);

export async function resetDemoData(prisma: PrismaClient) {
  // On repart d'une base propre (ordre imposé par les clés étrangères).
  await prisma.notification.deleteMany();
  await prisma.requestEvent.deleteMany();
  await prisma.closure.deleteMany();
  await prisma.accountRequest.deleteMany();
  await prisma.user.updateMany({ data: { managerId: null } });
  await prisma.user.deleteMany();

  // --- Comptes de démonstration : un par rôle ---
  const admin = await prisma.user.create({
    data: { name: "Alice Admin", email: "admin@demo.fr", role: "ADMIN", department: "Direction du musée" },
  });
  const hr = await prisma.user.create({
    data: { name: "Hugo RH", email: "rh@demo.fr", role: "HR", department: "Ressources humaines" },
  });
  const it = await prisma.user.create({
    // Équipes internationales : l'IT travaille depuis Bangalore, le manager depuis Dubaï.
    data: { name: "Inès IT", email: "it@demo.fr", role: "IT", department: "Numérique", timeZone: "Asia/Kolkata" },
  });
  const manager = await prisma.user.create({
    data: { name: "Marc Manager", email: "manager@demo.fr", role: "MANAGER", department: "Médiation et visites", timeZone: "Asia/Dubai" },
  });
  const employee = await prisma.user.create({
    data: {
      name: "Emma Employée",
      email: "emma@demo.fr",
      role: "EMPLOYEE",
      department: "Médiation et visites",
      jobTitle: "Guide-conférencière",
      managerId: manager.id,
      onboardingCompletedAt: inDays(-60),
    },
  });
  const leaving = await prisma.user.create({
    data: {
      name: "Paul Partant",
      email: "paul@demo.fr",
      role: "EMPLOYEE",
      status: "CLOSURE_SCHEDULED",
      department: "Médiation et visites",
      jobTitle: "Régisseur d'exposition",
      managerId: manager.id,
      onboardingCompletedAt: inDays(-400),
    },
  });

  // --- Demandes dans différents états, avec leur historique ---
  await prisma.accountRequest.create({
    data: {
      fullName: "Nora Nouvelle",
      email: "nora@demo.fr",
      jobTitle: "Commissaire d'exposition",
      department: "Expositions temporaires",
      startDate: inDays(10),
      equipment: ["Ordinateur portable", "Badge d'accès"],
      requesterId: hr.id,
      managerId: manager.id,
      // Envoyée il y a 36 h et pas encore prise en charge : la tâche quotidienne relancera.
      events: { create: [{ toStatus: "SUBMITTED", actorId: hr.id, note: "Demande créée", createdAt: inHours(-36) }] },
    },
  });

  await prisma.accountRequest.create({
    data: {
      fullName: "Samir Stagiaire",
      email: "samir@demo.fr",
      jobTitle: "Stagiaire en médiation",
      department: "Médiation et visites",
      startDate: inDays(5),
      equipment: ["Tablette de visite", "Audioguide"],
      status: "PAUSED",
      pauseReason: "Tablette de visite indisponible : demande de budget en cours",
      requesterId: hr.id,
      managerId: manager.id,
      reviewerId: admin.id,
      events: {
        create: [
          // En pause depuis 16 jours (délai prévu : 7) : dossier bloqué, l'alerte partira.
          { toStatus: "SUBMITTED", actorId: hr.id, note: "Demande créée", createdAt: inDays(-19) },
          { fromStatus: "SUBMITTED", toStatus: "IN_REVIEW", actorId: admin.id, createdAt: inDays(-18) },
          {
            fromStatus: "IN_REVIEW",
            toStatus: "PAUSED",
            actorId: it.id,
            note: "Tablette de visite indisponible : demande de budget en cours",
            createdAt: inDays(-16),
          },
        ],
      },
    },
  });

  await prisma.accountRequest.create({
    data: {
      fullName: employee.name,
      email: employee.email,
      jobTitle: "Guide-conférencière",
      department: "Médiation et visites",
      startDate: inDays(-60),
      equipment: ["Ordinateur portable"],
      status: "APPROVED",
      requesterId: hr.id,
      managerId: manager.id,
      reviewerId: admin.id,
      createdUserId: employee.id,
      events: {
        create: [
          { toStatus: "SUBMITTED", actorId: hr.id, createdAt: inDays(-65) },
          { fromStatus: "SUBMITTED", toStatus: "IN_REVIEW", actorId: admin.id, createdAt: inDays(-64) },
          { fromStatus: "IN_REVIEW", toStatus: "APPROVED", actorId: admin.id, createdAt: inDays(-63) },
        ],
      },
    },
  });

  // --- Un départ planifié ---
  const closeAt = inDays(7);
  await prisma.closure.create({
    data: {
      userId: leaving.id,
      scheduledById: hr.id,
      closeAt,
      retention: "STANDARD",
      ...computeDeadlines(closeAt, "STANDARD"),
      reason: "Fin de contrat",
    },
  });

  await prisma.notification.create({
    data: {
      userId: manager.id,
      kind: "departureScheduled",
      params: {
        name: leaving.name,
        closeAt: closeAt.toISOString(),
        deleteAt: computeDeadlines(closeAt, "STANDARD").deleteAt.toISOString(),
      },
      link: "/departs",
    },
  });

  // --- Un nouvel arrivant à mi-parcours de son accueil ---
  const newcomer = await prisma.user.create({
    data: {
      name: "Yanis Nouveau",
      email: "yanis@demo.fr",
      role: "EMPLOYEE",
      department: "Médiation et visites",
      jobTitle: "Médiateur numérique",
      managerId: manager.id,
      onboardingSteps: ["login", "mfa"],
    },
  });
  await prisma.accountRequest.create({
    data: {
      fullName: newcomer.name,
      email: newcomer.email,
      jobTitle: "Médiateur numérique",
      department: "Médiation et visites",
      startDate: inDays(-2),
      equipment: ["Ordinateur portable", "Tablette de visite", "Badge d'accès"],
      status: "APPROVED",
      requesterId: hr.id,
      managerId: manager.id,
      reviewerId: admin.id,
      createdUserId: newcomer.id,
      events: {
        create: [
          { toStatus: "SUBMITTED", actorId: hr.id, createdAt: inDays(-6) },
          { fromStatus: "SUBMITTED", toStatus: "IN_REVIEW", actorId: admin.id, createdAt: inDays(-5) },
          { fromStatus: "IN_REVIEW", toStatus: "APPROVED", actorId: admin.id, createdAt: inDays(-4) },
        ],
      },
    },
  });

  // --- Des départs à chaque étape, pour démontrer les échéances automatiques ---
  // (le bouton « Exécuter les échéances maintenant » de l'admin les traite)
  const departures: {
    name: string;
    email: string;
    status: "CLOSURE_SCHEDULED" | "CLOSED";
    closeIn: number;
    retention: RetentionPolicy;
    reason: string;
  }[] = [
    // Fermeture dans 2 jours : le rappel avant fermeture est dû.
    { name: "Bruno Bientôt", email: "bruno@demo.fr", status: "CLOSURE_SCHEDULED", closeIn: 2, retention: "STANDARD", reason: "Démission" },
    // Fermé il y a 25 jours, suppression dans 5 jours : le rappel avant suppression est dû.
    { name: "Claire Ancienne", email: "claire@demo.fr", status: "CLOSED", closeIn: -25, retention: "STANDARD", reason: "Fin de mission" },
    // Fermé il y a 31 jours : la conservation est terminée, les données doivent être supprimées.
    { name: "Denis Expiré", email: "denis@demo.fr", status: "CLOSED", closeIn: -31, retention: "STANDARD", reason: "Retraite" },
  ];
  for (const d of departures) {
    const person = await prisma.user.create({
      data: {
        name: d.name,
        email: d.email,
        role: "EMPLOYEE",
        status: d.status,
        department: "Médiation et visites",
        jobTitle: "Agent d'accueil",
        managerId: manager.id,
        onboardingCompletedAt: inDays(-500),
      },
    });
    const close = inDays(d.closeIn);
    await prisma.closure.create({
      data: {
        userId: person.id,
        scheduledById: hr.id,
        closeAt: close,
        retention: d.retention,
        ...computeDeadlines(close, d.retention),
        status: d.status === "CLOSED" ? "CLOSED" : "SCHEDULED",
        reminderSentAt: d.status === "CLOSED" ? inDays(d.closeIn - 3) : null,
        reason: d.reason,
      },
    });
  }

  // --- Une arrivée validée hier, dont le compte attend son activation ---
  const pending = await prisma.user.create({
    data: {
      name: "Léa Arrivée",
      email: "lea@demo.fr",
      role: "EMPLOYEE",
      department: "Médiation et visites",
      jobTitle: "Restauratrice d'œuvres",
      managerId: manager.id,
      activationToken: newActivationToken(),
      activationExpires: inDays(ACTIVATION_DAYS - 1),
    },
  });
  await prisma.accountRequest.create({
    data: {
      fullName: pending.name,
      email: pending.email,
      jobTitle: "Restauratrice d'œuvres",
      department: "Médiation et visites",
      startDate: inDays(3),
      equipment: ["Ordinateur portable", "Badge d'accès"],
      status: "APPROVED",
      requesterId: hr.id,
      managerId: manager.id,
      reviewerId: admin.id,
      createdUserId: pending.id,
      events: {
        create: [
          { toStatus: "SUBMITTED", actorId: hr.id, createdAt: inDays(-3) },
          { fromStatus: "SUBMITTED", toStatus: "IN_REVIEW", actorId: admin.id, createdAt: inDays(-2) },
          { fromStatus: "IN_REVIEW", toStatus: "APPROVED", actorId: admin.id, createdAt: inDays(-1) },
        ],
      },
    },
  });

  // --- « Qui a la main ? » : chaque étape a commencé au dernier changement d'état ---
  await prisma.$executeRaw`
    UPDATE "AccountRequest" r
    SET "stageSince" = COALESCE(
      (SELECT MAX(e."createdAt") FROM "RequestEvent" e WHERE e."requestId" = r."id"),
      r."createdAt"
    )`;

  // --- Le reste du musée : autres sites, autres équipes, tous les états ---
  await addDemoPopulation(prisma);

  // --- Mots de passe : tous les comptes déjà actifs reçoivent le mot de passe de démo ---
  await prisma.user.updateMany({
    where: { activationToken: null, status: { not: "DELETED" } },
    data: { passwordHash: await hashPassword(demoPassword()) },
  });
}
