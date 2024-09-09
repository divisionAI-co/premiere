/*
  Warnings:

  - You are about to drop the column `borderingLocation1` on the `Location` table. All the data in the column will be lost.
  - You are about to drop the column `borderingLocation2` on the `Location` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Location" RENAME COLUMN "borderingLocation1" To "leftNeighbour";
ALTER TABLE "Location" RENAME COLUMN "borderingLocation2" To "rightNeighbour";