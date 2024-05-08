/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `Pallet` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name]` on the table `StorageObject` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[eanCode]` on the table `StorageObjectType` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Pallet_code_key" ON "Pallet"("code");

-- CreateIndex
CREATE UNIQUE INDEX "StorageObject_name_key" ON "StorageObject"("name");

-- CreateIndex
CREATE UNIQUE INDEX "StorageObjectType_eanCode_key" ON "StorageObjectType"("eanCode");
