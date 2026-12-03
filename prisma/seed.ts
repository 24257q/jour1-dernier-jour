import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);

async function main() {
  // On repart d'une base propre (ordre imposé par les clés étrangères).
  await prisma.notification.deleteMany();
  await prisma.requestEvent.deleteMany();
  await prisma.closure.deleteMany();
  await prisma.accountRequest.deleteMany();
  await prisma.user.updateMany({ data: { managerId: null } });
  await prisma.user.deleteMany();

  // --- Comptes de démonstration : un par rôle ---
  const admin = await prisma.user.create({
    data: { name: "Alice Admin", email: "admin@demo.fr", role: "ADMIN", department: "Direction" },
  });
  const hr = await prisma.user.create({
    data: { name: "Hugo RH", email: "rh@demo.fr", role: "HR", department: "Ressources humaines" },
  });
  const it = await prisma.user.create({
    data: { name: "Inès IT", email: "it@demo.fr", role: "IT", department: "Informatique" },
  });
  const manager = await prisma.user.create({
    data: { name: "Marc Manager", email: "manager@demo.fr", role: "MANAGER", department: "Ingénierie" },
  });
  const employee = await prisma.user.create({
    data: {
      name: "Emma Employée",
      email: "emma@demo.fr",
      role: "EMPLOYEE",
      department: "Ingénierie",
      jobTitle: "Développeuse",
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
      department: "Ingénierie",
      jobTitle: "Technicien",
      managerId: manager.id,
      onboardingCompletedAt: inDays(-400),
    },
  });

  // --- Demandes dans différents états, avec leur historique ---
  await prisma.accountRequest.create({
    data: {
      fullName: "Nora Nouvelle",
      email: "nora@demo.fr",
      jobTitle: "Chargée de projet",
      department: "Ingénierie",
      startDate: inDays(10),
      equipment: ["Ordinateur portable", "Badge"],
      requesterId: hr.id,
      managerId: manager.id,
      events: { create: [{ toStatus: "SUBMITTED", actorId: hr.id, note: "Demande créée" }] },
    },
  });

  await prisma.accountRequest.create({
    data: {
      fullName: "Samir Stagiaire",
      email: "samir@demo.fr",
      jobTitle: "Stagiaire",
      department: "Ingénierie",
      startDate: inDays(5),
      equipment: ["Ordinateur portable", "Écran 27\""],
      status: "PAUSED",
      pauseReason: "Écran indisponible : demande de budget en cours",
      requesterId: hr.id,
      managerId: manager.id,
      reviewerId: admin.id,
      events: {
        create: [
          { toStatus: "SUBMITTED", actorId: hr.id, note: "Demande créée", createdAt: inDays(-3) },
          { fromStatus: "SUBMITTED", toStatus: "IN_REVIEW", actorId: admin.id, createdAt: inDays(-2) },
          {
            fromStatus: "IN_REVIEW",
            toStatus: "PAUSED",
            actorId: it.id,
            note: "Écran indisponible : demande de budget en cours",
            createdAt: inDays(-1),
          },
        ],
      },
    },
  });

  await prisma.accountRequest.create({
    data: {
      fullName: employee.name,
      email: employee.email,
      jobTitle: "Développeuse",
      department: "Ingénierie",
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
      deleteAt: new Date(closeAt.getTime() + 30 * DAY),
      mailboxWatchUntil: new Date(closeAt.getTime() + 30 * DAY),
      reason: "Fin de contrat",
    },
  });

  await prisma.notification.create({
    data: {
      userId: manager.id,
      title: "Départ planifié",
      body: `Le compte de ${leaving.name} sera fermé dans 7 jours.`,
    },
  });

  console.log("Données de démonstration créées.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
