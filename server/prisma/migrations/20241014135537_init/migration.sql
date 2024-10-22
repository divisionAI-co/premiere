-- AlterTable
ALTER TABLE "ClientCompanyHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "DepartmentHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "LocationHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "LocationNeighboursHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "PalletHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "StorageObjectHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "StorageObjectTypeHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "UserHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "WarehouseHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;
