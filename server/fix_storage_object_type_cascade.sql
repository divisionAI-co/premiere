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

-- Verify the changes
SELECT 
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints AS rc
    ON rc.constraint_name = tc.constraint_name
    AND rc.constraint_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND ccu.table_name = 'StorageObjectType'
ORDER BY tc.table_name, kcu.column_name; 