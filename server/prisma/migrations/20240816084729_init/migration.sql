-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "cdc" TEXT,
ADD COLUMN     "clientToInvoice" TEXT,
ADD COLUMN     "monthlyCost" TEXT,
ADD COLUMN     "mqBillable" TEXT,
ADD COLUMN     "mqEffective" TEXT,
ADD COLUMN     "prefferedClient" TEXT,
ADD COLUMN     "type" TEXT;
