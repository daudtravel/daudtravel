-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "photos" TEXT[] DEFAULT ARRAY[]::TEXT[];
