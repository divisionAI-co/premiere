-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE CASCADE ON UPDATE CASCADE;
