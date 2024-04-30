-- DropForeignKey
ALTER TABLE "File" DROP CONSTRAINT "File_storageObjectId_fkey";

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "locationId" TEXT,
ADD COLUMN     "palletId" TEXT,
ADD COLUMN     "storageObjectTypeId" TEXT;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_storageObjectId_fkey" FOREIGN KEY ("storageObjectId") REFERENCES "StorageObject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_storageObjectTypeId_fkey" FOREIGN KEY ("storageObjectTypeId") REFERENCES "StorageObjectType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_palletId_fkey" FOREIGN KEY ("palletId") REFERENCES "Pallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE CASCADE ON UPDATE CASCADE;
