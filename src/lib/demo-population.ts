import type { PrismaClient } from "../generated/prisma/client";
import type { RequestStatus, RetentionPolicy } from "../generated/prisma/enums";
import { computeDeadlines } from "./lifecycle";
import { ACTIVATION_DAYS, newActivationToken } from "./password";

/**
 * Population de démonstration : un musée en réseau sur plusieurs sites
 * (Paris, Stockholm, Nouakchott, Casablanca, Dubaï, Bangalore, Montréal), avec
 * des demandes et des départs dans tous les états possibles.
 *
 * S'ajoute aux comptes de `resetDemoData` (il faut qu'ils existent). Ne fait
 * rien si la population est déjà là : on peut l'appeler à chaque déploiement.
 * Les comptes actifs reçoivent ensuite le mot de passe de démonstration
 * (prisma/ensure-passwords.ts, ou la fin de resetDemoData).
 */

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
const inHours = (n: number) => new Date(Date.now() + n * 60 * 60 * 1000);

const MARKER = "sofia@demo.fr";

type Person = {
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  timeZone: string;
};

export async function addDemoPopulation(prisma: PrismaClient): Promise<number> {
  if (await prisma.user.findUnique({ where: { email: MARKER } })) return 0;

  const [admin, hr, it, marc] = await Promise.all(
    ["admin@demo.fr", "rh@demo.fr", "it@demo.fr", "manager@demo.fr"].map((email) =>
      prisma.user.findUnique({ where: { email } }),
    ),
  );
  if (!admin || !hr || !it || !marc) return 0; // base non initialisée : rien à compléter

  let created = 0;
  const user = async (p: Person & Record<string, unknown>) => {
    created++;
    return prisma.user.create({ data: { role: "EMPLOYEE", ...p } as Parameters<PrismaClient["user"]["create"]>[0]["data"] });
  };

  // --- Équipe élargie : une RH et deux managers sur d'autres sites ---
  const aicha = await user({
    name: "Aïcha Diallo", email: "aicha@demo.fr", role: "HR",
    department: "Ressources humaines", jobTitle: "Chargée RH", timeZone: "Africa/Nouakchott",
  });
  const sofia = await user({
    name: "Sofia Lindqvist", email: MARKER, role: "MANAGER",
    department: "Conservation", jobTitle: "Conservatrice en chef", timeZone: "Europe/Stockholm",
  });
  const karim = await user({
    name: "Karim Benali", email: "karim@demo.fr", role: "MANAGER",
    department: "Ateliers et régie", jobTitle: "Chef d'atelier muséographie", timeZone: "Africa/Casablanca",
  });
  const managers = { marc, sofia, karim };
  type ManagerKey = keyof typeof managers;

  // --- Historique d'une demande jusqu'à son état actuel ---
  const PATH: Record<RequestStatus, RequestStatus[]> = {
    SUBMITTED: ["SUBMITTED"],
    IN_REVIEW: ["SUBMITTED", "IN_REVIEW"],
    PAUSED: ["SUBMITTED", "IN_REVIEW", "PAUSED"],
    APPROVED: ["SUBMITTED", "IN_REVIEW", "APPROVED"],
    REJECTED: ["SUBMITTED", "IN_REVIEW", "REJECTED"],
  };
  const request = async (o: {
    person: Person;
    manager: ManagerKey;
    status: RequestStatus;
    /** Âge (en heures) de chaque événement, du premier au dernier. */
    ages: number[];
    startIn: number;
    equipment: string[];
    note?: string;
    createdUserId?: string;
    comment?: string;
  }) => {
    const requester = o.manager === "marc" ? hr : aicha;
    const statuses = PATH[o.status];
    const actor = (s: RequestStatus) => (s === "SUBMITTED" ? requester : s === "PAUSED" ? it : admin);
    const events = statuses.map((s, i) => ({
      fromStatus: i === 0 ? null : statuses[i - 1],
      toStatus: s,
      actorId: actor(s).id,
      note: i === 0 ? "Demande créée" : s === "PAUSED" || s === "REJECTED" ? o.note : undefined,
      createdAt: inHours(-o.ages[i]),
    }));
    await prisma.accountRequest.create({
      data: {
        fullName: o.person.name,
        email: o.person.email,
        jobTitle: o.person.jobTitle,
        department: o.person.department,
        startDate: inDays(o.startIn),
        equipment: o.equipment,
        comment: o.comment,
        status: o.status,
        pauseReason: o.status === "PAUSED" ? o.note : null,
        decisionNote: o.status === "REJECTED" ? o.note : null,
        requesterId: requester.id,
        managerId: managers[o.manager].id,
        reviewerId: o.status === "SUBMITTED" ? null : admin.id,
        createdUserId: o.createdUserId,
        createdAt: events[0].createdAt,
        stageSince: events[events.length - 1].createdAt,
        events: { create: events },
      },
    });
  };

  // --- Collaborateurs en poste (demande validée, accueil terminé) ---
  const staff: (Person & { manager: ManagerKey; since: number })[] = [
    { name: "Lucas Moreau", email: "lucas@demo.fr", department: "Médiation et visites", jobTitle: "Guide-conférencier", timeZone: "Europe/Paris", manager: "marc", since: 210 },
    { name: "Mariam Sy", email: "mariam@demo.fr", department: "Administration et finances", jobTitle: "Contrôleuse de gestion", timeZone: "Africa/Nouakchott", manager: "karim", since: 150 },
    { name: "Erik Johansson", email: "erik@demo.fr", department: "Conservation", jobTitle: "Conservateur, Salle Climat", timeZone: "Europe/Stockholm", manager: "sofia", since: 320 },
    { name: "Priya Raman", email: "priya@demo.fr", department: "Numérique", jobTitle: "Administratrice des systèmes de visite", timeZone: "Asia/Kolkata", manager: "marc", since: 95 },
    { name: "Omar Haddad", email: "omar@demo.fr", department: "Billetterie", jobTitle: "Responsable billetterie", timeZone: "Asia/Dubai", manager: "karim", since: 60 },
    { name: "Chloé Tremblay", email: "chloe@demo.fr", department: "Accueil des publics", jobTitle: "Agente d'accueil", timeZone: "America/Toronto", manager: "sofia", since: 45 },
    { name: "Youssef Alaoui", email: "youssef@demo.fr", department: "Ateliers et régie", jobTitle: "Technicien d'exposition", timeZone: "Africa/Casablanca", manager: "karim", since: 400 },
    { name: "Anna Nilsson", email: "anna@demo.fr", department: "Expositions temporaires", jobTitle: "Chargée d'expositions", timeZone: "Europe/Stockholm", manager: "sofia", since: 180 },
  ];
  for (const s of staff) {
    const { manager, since, ...p } = s;
    const u = await user({ ...p, managerId: managers[manager].id, onboardingCompletedAt: inDays(-since + 7) });
    await request({
      person: p, manager, status: "APPROVED", createdUserId: u.id,
      ages: [(since + 6) * 24, (since + 5) * 24, (since + 4) * 24], startIn: -since,
      equipment: ["Ordinateur portable", "Badge d'accès"],
    });
  }

  // --- Nouveaux arrivants à différentes étapes de leur accueil ---
  const newcomers: (Person & { manager: ManagerKey; steps: string[]; since: number })[] = [
    { name: "Ahmed Ould Cheikh", email: "ahmed@demo.fr", department: "Numérique", jobTitle: "Développeur de visites virtuelles", timeZone: "Africa/Nouakchott", manager: "marc", steps: ["login"], since: 1 },
    { name: "Ingrid Berg", email: "ingrid@demo.fr", department: "Conservation", jobTitle: "Documentaliste des collections", timeZone: "Europe/Stockholm", manager: "sofia", steps: ["login", "mfa", "equipment"], since: 4 },
    { name: "Fatima Zahra El Idrissi", email: "fatima@demo.fr", department: "Ateliers et régie", jobTitle: "Régisseuse des œuvres", timeZone: "Africa/Casablanca", manager: "karim", steps: ["login", "mfa", "equipment", "charter"], since: 6 },
  ];
  for (const n of newcomers) {
    const { manager, steps, since, ...p } = n;
    const u = await user({ ...p, managerId: managers[manager].id, onboardingSteps: steps });
    await request({
      person: p, manager, status: "APPROVED", createdUserId: u.id,
      ages: [(since + 5) * 24, (since + 4) * 24, (since + 3) * 24], startIn: -since,
      equipment: ["Ordinateur portable", "Audioguide", "Casque"],
    });
  }

  // --- Une arrivée validée, compte en attente d'activation ---
  const waiting: Person = { name: "Diego Santos", email: "diego@demo.fr", department: "Billetterie", jobTitle: "Chargé de partenariats", timeZone: "America/Sao_Paulo" };
  const diego = await user({
    ...waiting, managerId: karim.id,
    activationToken: newActivationToken(), activationExpires: inDays(ACTIVATION_DAYS - 2),
  });
  await request({
    person: waiting, manager: "karim", status: "APPROVED", createdUserId: diego.id,
    ages: [96, 72, 48], startIn: 6, equipment: ["Ordinateur portable", "Téléphone"],
  });

  // --- Demandes ouvertes : un exemple de chaque situation de « Qui a la main ? » ---
  const open: Parameters<typeof request>[0][] = [
    // Envoyée il y a 2 h : dans les délais.
    { person: { name: "Hélène Garnier", email: "helene@demo.fr", department: "Communication", jobTitle: "Chargée de communication", timeZone: "Europe/Paris" },
      manager: "marc", status: "SUBMITTED", ages: [2], startIn: 14, equipment: ["Ordinateur portable"] },
    // Envoyée il y a 3 jours (délai : 1 jour) : alerte envoyée aux RH, manager, admins.
    { person: { name: "Mohamed Lemine", email: "lemine@demo.fr", department: "Administration et finances", jobTitle: "Comptable", timeZone: "Africa/Nouakchott" },
      manager: "karim", status: "SUBMITTED", ages: [72], startIn: 4, equipment: ["Ordinateur portable", "Audioguide"] },
    // En cours depuis 5 h.
    { person: { name: "Lars Ekström", email: "lars@demo.fr", department: "Conservation", jobTitle: "Doctorant en histoire des sciences", timeZone: "Europe/Stockholm" },
      manager: "sofia", status: "IN_REVIEW", ages: [30, 5], startIn: 21, equipment: ["Ordinateur portable", "Badge d'accès"],
      comment: "Accès aux réserves des collections." },
    // En cours depuis 3 jours (délai : 2 jours) : relance envoyée à l'admin.
    { person: { name: "Rania Saleh", email: "rania@demo.fr", department: "Billetterie", jobTitle: "Hôtesse de billetterie", timeZone: "Asia/Riyadh" },
      manager: "karim", status: "IN_REVIEW", ages: [100, 72], startIn: 3, equipment: ["Ordinateur portable", "Téléphone"] },
    // En pause (matériel) depuis 2 jours.
    { person: { name: "Kevin Dubois", email: "kevin@demo.fr", department: "Ateliers et régie", jobTitle: "Menuisier scénographe", timeZone: "Europe/Paris" },
      manager: "karim", status: "PAUSED", ages: [120, 96, 48], startIn: 9, equipment: ["Tablette de visite", "Badge d'accès"],
      note: "Tablettes de visite en rupture : livraison prévue la semaine prochaine" },
    // En pause (budget) depuis 10 jours.
    { person: { name: "Arjun Mehta", email: "arjun@demo.fr", department: "Numérique", jobTitle: "Analyste de fréquentation", timeZone: "Asia/Kolkata" },
      manager: "marc", status: "PAUSED", ages: [300, 280, 240], startIn: 2, equipment: ["Ordinateur portable", "Tablette de visite"],
      note: "Tablettes de visite : validation du budget par la direction du musée" },
    // Refusées, avec leur motif.
    { person: { name: "Julie Martin", email: "julie@demo.fr", department: "Communication", jobTitle: "Stagiaire", timeZone: "Europe/Paris" },
      manager: "marc", status: "REJECTED", ages: [200, 190, 180], startIn: -3, equipment: ["Ordinateur portable"],
      note: "Doublon : une demande existe déjà pour cette personne" },
    { person: { name: "Noah Williams", email: "noah@demo.fr", department: "Accueil des publics", jobTitle: "Guide prestataire", timeZone: "America/New_York" },
      manager: "sofia", status: "REJECTED", ages: [150, 140, 130], startIn: 8, equipment: ["Ordinateur portable"],
      note: "Prestataire externe : l'accès passe par le portail partenaires" },
  ];
  for (const o of open) await request(o);

  // --- Départs : un exemple par étape ---
  const departures: (Person & {
    manager: ManagerKey; closeIn: number; retention: RetentionPolicy; reason: string;
    state: "SCHEDULED" | "CLOSED" | "DELETED" | "CANCELLED";
  })[] = [
    { name: "Thomas Leroy", email: "thomas@demo.fr", department: "Billetterie", jobTitle: "Agent de billetterie", timeZone: "Europe/Paris", manager: "karim", closeIn: 14, retention: "STANDARD", reason: "Mutation au musée de Lyon", state: "SCHEDULED" },
    { name: "Sara Ahmadi", email: "sara@demo.fr", department: "Conservation", jobTitle: "Historienne des collections", timeZone: "Asia/Dubai", manager: "sofia", closeIn: 30, retention: "LONG", reason: "Fin de contrat de recherche (inventaire des collections à conserver)", state: "SCHEDULED" },
    { name: "Olivier Petit", email: "olivier@demo.fr", department: "Administration et finances", jobTitle: "Trésorier", timeZone: "Europe/Paris", manager: "karim", closeIn: -10, retention: "LONG", reason: "Retraite", state: "CLOSED" },
    { name: "Ines Ferreira", email: "inesf@demo.fr", department: "Accueil des publics", jobTitle: "Médiatrice", timeZone: "America/Sao_Paulo", manager: "sofia", closeIn: 20, retention: "STANDARD", reason: "Démission retirée", state: "CANCELLED" },
    { name: "Ancien collaborateur", email: "ancien1@demo.fr", department: "Ateliers et régie", jobTitle: "Technicien d'exposition", timeZone: "Europe/Paris", manager: "karim", closeIn: -45, retention: "STANDARD", reason: "Fin de contrat", state: "DELETED" },
    { name: "Ancienne collaboratrice", email: "ancien2@demo.fr", department: "Billetterie", jobTitle: "Agente de billetterie", timeZone: "Asia/Dubai", manager: "karim", closeIn: -120, retention: "LONG", reason: "Démission", state: "DELETED" },
  ];
  for (const d of departures) {
    const { manager, closeIn, retention, reason, state, ...p } = d;
    const u = await user({
      ...p,
      status: state === "SCHEDULED" ? "CLOSURE_SCHEDULED" : state === "CANCELLED" ? "ACTIVE" : state,
      managerId: managers[manager].id,
      onboardingCompletedAt: inDays(-700),
    });
    const close = inDays(closeIn);
    const deadlines = computeDeadlines(close, retention);
    await prisma.closure.create({
      data: {
        userId: u.id,
        scheduledById: manager === "marc" ? hr.id : aicha.id,
        closeAt: close,
        retention,
        ...deadlines,
        status: state,
        reminderSentAt: closeIn < 0 ? inDays(closeIn - 3) : null,
        deletionReminderSentAt: state === "DELETED" ? new Date(deadlines.deleteAt.getTime() - 7 * DAY) : null,
        reason: state === "DELETED" ? null : reason,
      },
    });
    if (state === "DELETED") {
      // Comme après la suppression RGPD : il ne reste qu'une trace anonyme.
      await prisma.user.update({
        where: { id: u.id },
        data: { name: "Compte supprimé", email: `supprime-${u.id}@anonyme.invalid`, jobTitle: null, department: null },
      });
    }
  }

  // --- Quelques notifications pour les nouveaux managers ---
  await prisma.notification.createMany({
    data: [
      { userId: sofia.id, kind: "departureScheduled", link: "/departs",
        params: { name: "Sara Ahmadi", closeAt: inDays(30).toISOString(), deleteAt: computeDeadlines(inDays(30), "LONG").deleteAt.toISOString() } },
      { userId: karim.id, kind: "departureScheduled", link: "/departs",
        params: { name: "Thomas Leroy", closeAt: inDays(14).toISOString(), deleteAt: computeDeadlines(inDays(14), "STANDARD").deleteAt.toISOString() } },
    ],
  });

  return created;
}
