/*
  Warnings:

  - You are about to drop the column `userId` on the `Department` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `StorageObject` table. All the data in the column will be lost.
  - You are about to drop the column `clientCode` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `Warehouse` table. All the data in the column will be lost.
  - You are about to drop the column `isExternalSupplier` on the `Warehouse` table. All the data in the column will be lost.
  - You are about to drop the `_ClientCoworker` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_UserToDepartment` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `clientCompanyId` to the `Department` table without a default value. This is not possible if the table is not empty.
  - Added the required column `departmentId` to the `StorageObject` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `StorageObject` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `StorageObjectType` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `quantityType` on the `StorageObjectType` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "QuantityType" AS ENUM ('SINGLE', 'MULTIPLE');

-- DropForeignKey
ALTER TABLE "Department" DROP CONSTRAINT "Department_userId_fkey";

-- DropForeignKey
ALTER TABLE "StorageObject" DROP CONSTRAINT "StorageObject_clientId_fkey";

-- DropForeignKey
ALTER TABLE "Warehouse" DROP CONSTRAINT "Warehouse_clientId_fkey";

-- DropForeignKey
ALTER TABLE "_ClientCoworker" DROP CONSTRAINT "_ClientCoworker_A_fkey";

-- DropForeignKey
ALTER TABLE "_ClientCoworker" DROP CONSTRAINT "_ClientCoworker_B_fkey";

-- DropForeignKey
ALTER TABLE "_UserToDepartment" DROP CONSTRAINT "_UserToDepartment_A_fkey";

-- DropForeignKey
ALTER TABLE "_UserToDepartment" DROP CONSTRAINT "_UserToDepartment_B_fkey";

-- DropIndex
DROP INDEX "Department_name_key";

-- AlterTable
ALTER TABLE "Department" DROP COLUMN "userId",
ADD COLUMN     "clientCompanyId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Pallet" ADD COLUMN     "code" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "StorageObject" DROP COLUMN "clientId",
ADD COLUMN     "company" TEXT,
ADD COLUMN     "departmentId" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "StorageObjectType" ADD COLUMN     "name" TEXT NOT NULL,
DROP COLUMN "quantityType",
ADD COLUMN     "quantityType" "QuantityType" NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "clientCode";

-- AlterTable
ALTER TABLE "Warehouse" DROP COLUMN "clientId",
DROP COLUMN "isExternalSupplier",
ADD COLUMN     "clientCompanyId" TEXT;

-- DropTable
DROP TABLE "_ClientCoworker";

-- DropTable
DROP TABLE "_UserToDepartment";

-- CreateTable
CREATE TABLE "ClientCompany" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "ClientCompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CoworkerToCompany" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "_CompanyClientsToDepartment" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientCompany_name_key" ON "ClientCompany"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ClientCompany_code_key" ON "ClientCompany"("code");

-- CreateIndex
CREATE UNIQUE INDEX "_CoworkerToCompany_AB_unique" ON "_CoworkerToCompany"("A", "B");

-- CreateIndex
CREATE INDEX "_CoworkerToCompany_B_index" ON "_CoworkerToCompany"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_CompanyClientsToDepartment_AB_unique" ON "_CompanyClientsToDepartment"("A", "B");

-- CreateIndex
CREATE INDEX "_CompanyClientsToDepartment_B_index" ON "_CompanyClientsToDepartment"("B");

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_clientCompanyId_fkey" FOREIGN KEY ("clientCompanyId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_clientCompanyId_fkey" FOREIGN KEY ("clientCompanyId") REFERENCES "ClientCompany"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageObject" ADD CONSTRAINT "StorageObject_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CoworkerToCompany" ADD CONSTRAINT "_CoworkerToCompany_A_fkey" FOREIGN KEY ("A") REFERENCES "ClientCompany"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CoworkerToCompany" ADD CONSTRAINT "_CoworkerToCompany_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CompanyClientsToDepartment" ADD CONSTRAINT "_CompanyClientsToDepartment_A_fkey" FOREIGN KEY ("A") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CompanyClientsToDepartment" ADD CONSTRAINT "_CompanyClientsToDepartment_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
