import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create users
  // In your migration script or service, use the following:
  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW LocationsView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "Location" 
       UNION ALL 
       SELECT * FROM "LocationHistory");
  `

  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW PalletsView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "Pallet" 
       UNION ALL 
       SELECT * FROM "PalletHistory");
  `

  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW StorageObjectsView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "StorageObject" 
       UNION ALL 
       SELECT * FROM "StorageObjectHistory");
  `

  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW WarehouseView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "Warehouse" 
       UNION ALL 
       SELECT * FROM "WarehouseHistory");
  `

  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW DepartmentsView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "Department" 
       UNION ALL 
       SELECT * FROM "DepartmentHistory");
  `

  await prisma.$executeRaw`
    CREATE OR REPLACE VIEW StorageObjectTypesView AS 
      (SELECT gen_random_uuid()::text AS "uniqueId", * FROM "StorageObjectType" 
       UNION ALL 
       SELECT * FROM "StorageObjectTypeHistory");
  `

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    // process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
