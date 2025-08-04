-- Fix StorageObjectType deletion by adding CASCADE DELETE to foreign key constraints
-- This will allow deletion of StorageObjectType and automatically delete related records

-- Drop existing foreign key constraints
ALTER TABLE "StorageObject" DROP CONSTRAINT IF EXISTS "StorageObject_storageObjectTypeId_fkey";
ALTER TABLE "ClientStorageObject" DROP CONSTRAINT IF EXISTS "ClientStorageObject_storageObjectTypeId_fkey";

-- Recreate constraints with CASCADE DELETE
ALTER TABLE "StorageObject" 
ADD CONSTRAINT "StorageObject_storageObjectTypeId_fkey" 
FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE CASCADE;

ALTER TABLE "ClientStorageObject" 
ADD CONSTRAINT "ClientStorageObject_storageObjectTypeId_fkey" 
FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE CASCADE; 