-- DropForeignKey
ALTER TABLE "Warehouse" DROP CONSTRAINT "Warehouse_clientId_fkey";

-- AlterTable
ALTER TABLE "Warehouse" ALTER COLUMN "clientId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
