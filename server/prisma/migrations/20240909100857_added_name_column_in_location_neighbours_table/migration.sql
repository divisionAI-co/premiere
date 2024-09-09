/*
  Warnings:

  - Added the required column `name` to the `LocationNeighbours` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "LocationNeighbours" ADD COLUMN     "name" TEXT NOT NULL;
