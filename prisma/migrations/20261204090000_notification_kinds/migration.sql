-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "kind" TEXT,
ADD COLUMN     "params" JSONB,
ALTER COLUMN "title" SET DEFAULT '',
ALTER COLUMN "body" SET DEFAULT '';

