/**
 * Lancé au déploiement (vercel-build), après les migrations : les comptes
 * actifs créés avant l'arrivée des mots de passe reçoivent le mot de passe
 * de démonstration (DEMO_PASSWORD). Sans effet si tous en ont déjà un.
 * Les comptes de démonstration IT et manager reçoivent leur fuseau (Inde, Dubaï).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 10) {
  console.log("DEMO_PASSWORD absente : aucun mot de passe initialisé.");
  process.exit(0);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

hashPassword(password)
  .then((passwordHash) =>
    prisma.user.updateMany({
      where: { passwordHash: null, activationToken: null, status: { in: ["ACTIVE", "CLOSURE_SCHEDULED"] } },
      data: { passwordHash },
    }),
  )
  .then(({ count }) => console.log(`Mots de passe initialisés : ${count} compte(s).`))
  // Équipes internationales de la démonstration (seulement si le fuseau n'a pas été choisi).
  .then(() =>
    Promise.all([
      prisma.user.updateMany({ where: { email: "it@demo.fr", timeZone: "Europe/Paris" }, data: { timeZone: "Asia/Kolkata" } }),
      prisma.user.updateMany({ where: { email: "manager@demo.fr", timeZone: "Europe/Paris" }, data: { timeZone: "Asia/Dubai" } }),
    ]),
  )
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
