/**
 * Lancé au déploiement (vercel-build), après les migrations : complète les
 * données de démonstration avec la population de l'entreprise (autres sites,
 * demandes et départs dans tous les états). Sans effet si elle est déjà là,
 * ou si la base n'a pas encore été initialisée (npm run db:seed).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { addDemoPopulation } from "../src/lib/demo-population";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

addDemoPopulation(prisma)
  .then((count) => console.log(count ? `Population de démonstration : ${count} compte(s) ajouté(s).` : "Population de démonstration déjà présente."))
  .catch((e) => {
    // Ne bloque jamais le déploiement : ce ne sont que des données de démonstration.
    console.error("Population de démonstration non ajoutée :", e);
  })
  .finally(() => prisma.$disconnect());
