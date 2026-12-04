/**
 * Lancé au déploiement (vercel-build), après les migrations : complète les
 * données de démonstration avec la population du musée (autres sites,
 * demandes et départs dans tous les états). Sans effet si elle est déjà là,
 * ou si la base n'a pas encore été initialisée (npm run db:seed).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { addDemoPopulation } from "../src/lib/demo-population";
import { resetDemoData } from "../src/lib/demo-data";

/** Les données d'avant le contexte « musée » sont remplacées une seule fois. */
const MUSEUM_DEPARTMENT = "Direction du musée";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const admin = await prisma.user.findUnique({ where: { email: "admin@demo.fr" }, select: { department: true } });
  if (admin && admin.department !== MUSEUM_DEPARTMENT) {
    await resetDemoData(prisma);
    return "Données de démonstration réinitialisées pour le musée.";
  }
  const count = await addDemoPopulation(prisma);
  return count ? `Population de démonstration : ${count} compte(s) ajouté(s).` : "Population de démonstration déjà présente.";
}

main()
  .then((message) => console.log(message))
  .catch((e) => {
    // Ne bloque jamais le déploiement : ce ne sont que des données de démonstration.
    console.error("Population de démonstration non ajoutée :", e);
  })
  .finally(() => prisma.$disconnect());
