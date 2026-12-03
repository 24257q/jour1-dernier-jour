/**
 * Lancé à chaque déploiement (vercel-build), après les migrations :
 * - les comptes de démonstration (DEMO_LOGINS) reçoivent le mot de passe
 *   DEMO_PASSWORD actuel et sont déverrouillés : le mot de passe des comptes
 *   de démo est donc toujours celui défini dans Vercel, même après un
 *   changement de la variable ou une réinitialisation des données ;
 * - les autres comptes actifs sans mot de passe ni lien d'activation
 *   reçoivent aussi ce mot de passe.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { DEMO_LOGINS } from "../src/lib/demo-data";

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 10) {
  console.log("DEMO_PASSWORD absente ou trop courte : aucun mot de passe initialisé.");
  process.exit(0);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const passwordHash = await hashPassword(password!);
  const demo = await prisma.user.updateMany({
    where: { email: { in: DEMO_LOGINS }, status: { in: ["ACTIVE", "CLOSURE_SCHEDULED"] } },
    data: { passwordHash, activationToken: null, activationExpires: null, failedLogins: 0, lockedUntil: null },
  });
  const others = await prisma.user.updateMany({
    where: { passwordHash: null, activationToken: null, status: { in: ["ACTIVE", "CLOSURE_SCHEDULED"] } },
    data: { passwordHash },
  });
  console.log(`Comptes de démonstration synchronisés avec DEMO_PASSWORD : ${demo.count} ; autres comptes initialisés : ${others.count}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
