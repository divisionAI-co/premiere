/*
  Warnings:

  - You are about to drop the column `warehouseId` on the `StorageObject` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "StorageObject" DROP CONSTRAINT "StorageObject_warehouseId_fkey";

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "clientStorageObjectTypeId" TEXT;

-- AlterTable
ALTER TABLE "StorageObject" DROP COLUMN "warehouseId";

-- CreateTable
CREATE TABLE "ClientStorageObject" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "description" TEXT,
    "company" TEXT,
    "quantity" INTEGER NOT NULL,
    "cdc" TEXT,
    "society" TEXT,
    "reserved" TEXT,
    "contactPerson" TEXT,
    "state" "State" NOT NULL,
    "flag" BOOLEAN NOT NULL DEFAULT false,
    "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "origin" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "storageObjectTypeId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),
    CONSTRAINT "ClientStorageObject_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientStorageObject_name_key" ON "ClientStorageObject"("name");

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_clientStorageObjectTypeId_fkey" FOREIGN KEY ("clientStorageObjectTypeId") REFERENCES "ClientStorageObject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientStorageObject" ADD CONSTRAINT "ClientStorageObject_storageObjectTypeId_fkey" FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientStorageObject" ADD CONSTRAINT "ClientStorageObject_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientStorageObject" ADD CONSTRAINT "ClientStorageObject_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
