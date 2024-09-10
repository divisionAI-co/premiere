/*
  Warnings:

  - Made the column `locationNeighbourId` on table `Pallet` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Pallet" ALTER COLUMN "locationNeighbourId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_locationNeighbourId_fkey" FOREIGN KEY ("locationNeighbourId") REFERENCES "LocationNeighbours"("id") ON DELETE CASCADE ON UPDATE CASCADE;
