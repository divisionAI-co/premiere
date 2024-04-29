/*
  Warnings:

  - Changed the type of `state` on the `StorageObject` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "State" AS ENUM ('NUOVO', 'BUONO', 'PESSIMO');

-- DropForeignKey
ALTER TABLE "Location" DROP CONSTRAINT "Location_warehouseId_fkey";

-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "note" TEXT;

-- AlterTable
ALTER TABLE "Pallet" ADD COLUMN     "note" TEXT;

-- AlterTable
ALTER TABLE "StorageObject" DROP COLUMN "state",
ADD COLUMN     "state" "State" NOT NULL;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
