/*
  Warnings:

  - Made the column `warehouseId` on table `StorageObject` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "StorageObject" ALTER COLUMN "warehouseId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "StorageObject" ADD CONSTRAINT "StorageObject_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
