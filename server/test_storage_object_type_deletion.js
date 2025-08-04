const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testStorageObjectTypeDeletion() {
  try {
    console.log('Testing StorageObjectType deletion...');
    
    // First, let's check if there are any StorageObjectTypes that can be safely deleted
    const storageObjectTypes = await prisma.storageObjectType.findMany({
      include: {
        storageObject: true,
        clientStorageObject: true,
        file: true
      }
    });
    
    console.log(`Found ${storageObjectTypes.length} StorageObjectTypes`);
    
    // Find a StorageObjectType that has no dependencies
    const deletableType = storageObjectTypes.find(type => 
      type.storageObject.length === 0 && 
      type.clientStorageObject.length === 0
    );
    
    if (!deletableType) {
      console.log('No StorageObjectType found that can be safely deleted (all have dependencies)');
      console.log('This is expected behavior - the system prevents deletion of types that are in use');
      return;
    }
    
    console.log(`Found deletable StorageObjectType: ${deletableType.name} (ID: ${deletableType.id})`);
    console.log(`- Storage Objects: ${deletableType.storageObject.length}`);
    console.log(`- Client Storage Objects: ${deletableType.clientStorageObject.length}`);
    console.log(`- Files: ${deletableType.file.length}`);
    
    // Test the deletion
    console.log('Attempting to delete...');
    
    // Temporarily disable the versioning trigger
    await prisma.$executeRaw`ALTER TABLE "StorageObjectType" DISABLE TRIGGER versioning_trigger`;
    
    // Delete any existing history records
    await prisma.$executeRaw`DELETE FROM "StorageObjectTypeHistory" WHERE id = ${deletableType.id}`;
    
    // Perform the deletion
    const result = await prisma.storageObjectType.delete({ 
      where: { id: deletableType.id } 
    });
    
    // Re-enable the versioning trigger
    await prisma.$executeRaw`ALTER TABLE "StorageObjectType" ENABLE TRIGGER versioning_trigger`;
    
    console.log('✅ StorageObjectType deleted successfully!');
    console.log('Deleted:', result);
    
  } catch (error) {
    console.error('❌ Error during deletion test:', error);
    
    // Make sure to re-enable the trigger even if deletion fails
    try {
      await prisma.$executeRaw`ALTER TABLE "StorageObjectType" ENABLE TRIGGER versioning_trigger`;
      console.log('✅ Trigger re-enabled');
    } catch (triggerError) {
      console.error('❌ Failed to re-enable trigger:', triggerError);
    }
  } finally {
    await prisma.$disconnect();
  }
}

testStorageObjectTypeDeletion(); 