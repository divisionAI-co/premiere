-- AlterTable
ALTER TABLE "ClientCompany" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "LocationNeighbours" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "Pallet" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "StorageObject" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "StorageObjectType" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- AlterTable
ALTER TABLE "UserHistory" ALTER COLUMN "uniqueId" SET DEFAULT gen_random_uuid()::text;

-- AlterTable
ALTER TABLE "Warehouse" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- CreateTable
CREATE TABLE "ClientCompanyHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "gucciShowroom" INTEGER NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "ClientCompanyHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "DepartmentHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "clientCompanyId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "DepartmentHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "StorageObjectHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "description" TEXT,
    "company" TEXT,
    "quantity" INTEGER NOT NULL,
    "state" "State" NOT NULL,
    "flag" BOOLEAN NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "origin" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "storageObjectTypeId" TEXT NOT NULL,
    "palletId" TEXT,
    "departmentId" TEXT NOT NULL,
    "cdc" TEXT,
    "contactPerson" TEXT,
    "reserved" TEXT,
    "society" TEXT,
    "warehouseId" TEXT NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "StorageObjectHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "StorageObjectTypeHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "eanCode" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "description" TEXT,
    "quantityType" "QuantityType" NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "StorageObjectTypeHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "WarehouseHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "streetName" TEXT,
    "postCode" TEXT,
    "locality" TEXT,
    "province" TEXT,
    "country" TEXT,
    "clientCompanyId" TEXT,
    "order" INTEGER NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "WarehouseHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "PalletHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "note" TEXT,
    "code" TEXT,
    "dimension" TEXT NOT NULL,
    "isOccupiedBySingleObject" BOOLEAN NOT NULL,
    "locationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "flag" BOOLEAN NOT NULL,
    "mqBillable" TEXT,
    "mqEffective" TEXT,
    "cdc" TEXT,
    "clientId" TEXT,
    "departmentId" TEXT,
    "locationNeighbourId" TEXT NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "PalletHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "LocationHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "note" TEXT,
    "coordinates" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "cdc" TEXT,
    "clientToInvoice" TEXT,
    "monthlyCost" TEXT,
    "mqBillable" TEXT,
    "mqEffective" TEXT,
    "prefferedClient" TEXT,
    "type" TEXT,
    "leftNeighbour" TEXT,
    "rightNeighbour" TEXT,
    "isLocationFull" BOOLEAN,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "LocationHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "LocationNeighboursHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "positionId1" TEXT NOT NULL,
    "positionId2" TEXT,
    "positionId3" TEXT,
    "free" BOOLEAN NOT NULL,
    "priority" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "LocationNeighboursHistory_pkey" PRIMARY KEY ("uniqueId")
);

-- CreateTable
CREATE TABLE "FileHistory" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "storageObjectId" TEXT,
    "storageObjectTypeId" TEXT,
    "palletId" TEXT,
    "locationId" TEXT,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "FileHistory_pkey" PRIMARY KEY ("id")
);
