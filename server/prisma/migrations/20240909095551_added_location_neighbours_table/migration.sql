-- CreateTable
CREATE TABLE "LocationNeighbours" (
    "id" TEXT NOT NULL,
    "positionId1" TEXT NOT NULL,
    "positionId2" TEXT,
    "positionId3" TEXT,
    "free" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "count" INTEGER NOT NULL DEFAULT 1,
    "warehouseId" TEXT NOT NULL,

    CONSTRAINT "LocationNeighbours_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LocationNeighbours" ADD CONSTRAINT "LocationNeighbours_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
