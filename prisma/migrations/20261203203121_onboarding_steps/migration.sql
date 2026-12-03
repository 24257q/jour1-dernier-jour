-- AlterTable
ALTER TABLE "User" ADD COLUMN     "onboardingSteps" TEXT[] DEFAULT ARRAY[]::TEXT[];
