-- AlterTable
ALTER TABLE "AccountRequest" ADD COLUMN     "nudgeLevel" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "nudgedAt" TIMESTAMP(3),
ADD COLUMN     "stageSince" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "timeZone" TEXT NOT NULL DEFAULT 'Europe/Paris';


-- Les dossiers existants : l'étape en cours a commencé au dernier changement d'état.
UPDATE "AccountRequest" r
SET "stageSince" = COALESCE(
  (SELECT MAX(e."createdAt") FROM "RequestEvent" e WHERE e."requestId" = r."id"),
  r."createdAt"
);
