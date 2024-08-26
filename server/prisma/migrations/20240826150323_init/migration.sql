-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
