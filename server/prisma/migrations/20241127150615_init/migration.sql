-- AlterTable
ALTER TABLE "ClientStorageObject" ADD COLUMN     "lastMovementDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ClientStorageObjectHistory" ADD COLUMN     "lastMovementDate" TIMESTAMP(3);
