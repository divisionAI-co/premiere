-- DropForeignKey
ALTER TABLE "StorageObject" DROP CONSTRAINT "StorageObject_palletId_fkey";

-- AlterTable
ALTER TABLE "StorageObject" ALTER COLUMN "palletId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "StorageObject" ADD CONSTRAINT "StorageObject_palletId_fkey" FOREIGN KEY ("palletId") REFERENCES "Pallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
