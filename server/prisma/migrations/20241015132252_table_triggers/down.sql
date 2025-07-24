-- Drop triggers
DROP TRIGGER IF EXISTS versioning_trigger ON "User";
DROP TRIGGER IF EXISTS versioning_trigger ON "ClientCompany";
DROP TRIGGER IF EXISTS versioning_trigger ON "Department";
DROP TRIGGER IF EXISTS versioning_trigger ON "File";
DROP TRIGGER IF EXISTS versioning_trigger ON "Location";
DROP TRIGGER IF EXISTS versioning_trigger ON "LocationNeighbours";
DROP TRIGGER IF EXISTS versioning_trigger ON "Pallet";
DROP TRIGGER IF EXISTS versioning_trigger ON "StorageObject";
DROP TRIGGER IF EXISTS versioning_trigger ON "StorageObjectType";
DROP TRIGGER IF EXISTS versioning_trigger ON "Warehouse";

-- Drop system period columns
ALTER TABLE "User" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "ClientCompany" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "Department" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "File" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "Location" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "LocationNeighbours" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "Pallet" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "StorageObject" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "StorageObjectType" DROP COLUMN IF EXISTS sys_period;
ALTER TABLE "Warehouse" DROP COLUMN IF EXISTS sys_period;

-- Drop history tables
DROP TABLE IF EXISTS "UserHistory";
DROP TABLE IF EXISTS "ClientCompanyHistory";
DROP TABLE IF EXISTS "DepartmentHistory";
DROP TABLE IF EXISTS "FileHistory";
DROP TABLE IF EXISTS "LocationHistory";
DROP TABLE IF EXISTS "LocationNeighboursHistory";
DROP TABLE IF EXISTS "PalletHistory";
DROP TABLE IF EXISTS "StorageObjectHistory";
DROP TABLE IF EXISTS "StorageObjectTypeHistory";
DROP TABLE IF EXISTS "WarehouseHistory";

-- Drop the versioning function
DROP FUNCTION IF EXISTS versioning(); 