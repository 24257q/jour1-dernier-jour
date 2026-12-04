-- AlterTable
ALTER TABLE "AccountRequest" ADD COLUMN     "personalEmail" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activationEmailError" TEXT,
ADD COLUMN     "activationEmailSentAt" TIMESTAMP(3),
ADD COLUMN     "activationEmailTo" TEXT;

