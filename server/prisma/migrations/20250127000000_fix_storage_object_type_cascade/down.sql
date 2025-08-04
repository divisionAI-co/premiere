-- Revert CASCADE DELETE changes for StorageObjectType foreign key constraints

-- Drop CASCADE constraints
ALTER TABLE "StorageObject" DROP CONSTRAINT IF EXISTS "StorageObject_storageObjectTypeId_fkey";
ALTER TABLE "ClientStorageObject" DROP CONSTRAINT IF EXISTS "ClientStorageObject_storageObjectTypeId_fkey";

-- Recreate constraints without CASCADE DELETE (default behavior)
ALTER TABLE "StorageObject" 
ADD CONSTRAINT "StorageObject_storageObjectTypeId_fkey" 
FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id");

ALTER TABLE "ClientStorageObject" 
ADD CONSTRAINT "ClientStorageObject_storageObjectTypeId_fkey" 
FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id"); 