/*
  Warnings:

  - You are about to drop the column `sys_period` on the `ClientStorageObject` table. All the data in the column will be lost.
  - You are about to drop the column `warehouseId` on the `StorageObjectHistory` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ClientStorageObject" DROP COLUMN "sys_period";

-- AlterTable
ALTER TABLE "StorageObjectHistory" DROP COLUMN "warehouseId";
