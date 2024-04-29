-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "order" SERIAL NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "order" SERIAL NOT NULL;

-- AlterTable
ALTER TABLE "Warehouse" ADD COLUMN     "order" SERIAL NOT NULL;
