-- DropForeignKey
ALTER TABLE "ClientStorageObject" DROP CONSTRAINT "ClientStorageObject_storageObjectTypeId_fkey";

-- DropForeignKey
ALTER TABLE "StorageObject" DROP CONSTRAINT "StorageObject_storageObjectTypeId_fkey";

-- AddForeignKey
ALTER TABLE "StorageObject" ADD CONSTRAINT "StorageObject_storageObjectTypeId_fkey" FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientStorageObject" ADD CONSTRAINT "ClientStorageObject_storageObjectTypeId_fkey" FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
