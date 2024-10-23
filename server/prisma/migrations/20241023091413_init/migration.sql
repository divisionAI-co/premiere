-- AlterTable
ALTER TABLE "ClientStorageObject" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- CreateTable
CREATE TABLE "ClientStorageObjectHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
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
    "flag" BOOLEAN NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "origin" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "storageObjectTypeId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "ClientStorageObjectHistory_pkey" PRIMARY KEY ("uniqueId")
);
