/*
  Warnings:

  - You are about to drop the column `borderingLocation1` on the `Location` table. All the data in the column will be lost.
  - You are about to drop the column `borderingLocation2` on the `Location` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Location" DROP COLUMN "borderingLocation1",
DROP COLUMN "borderingLocation2",
ADD COLUMN     "leftNeighbour" TEXT,
ADD COLUMN     "rightNeighbour" TEXT;
