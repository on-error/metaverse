-- DropForeignKey
ALTER TABLE "Space" DROP CONSTRAINT "Space_mapId_fkey";

-- AlterTable
ALTER TABLE "Space" ALTER COLUMN "mapId" DROP NOT NULL;
