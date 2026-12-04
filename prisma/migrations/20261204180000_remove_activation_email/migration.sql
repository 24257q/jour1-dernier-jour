-- AlterTable
ALTER TABLE "AccountRequest" DROP COLUMN "personalEmail";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "activationEmailError",
DROP COLUMN "activationEmailSentAt",
DROP COLUMN "activationEmailTo";

