const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testCascadeFix() {
    console.log('🧪 Testing StorageObjectType CASCADE DELETE fix...\n');

    try {
        // First, let's check current foreign key constraints
        console.log('🔍 Current foreign key constraints:');
        const constraints = await prisma.$queryRawUnsafe(`
            SELECT 
                tc.table_name,
                kcu.column_name,
                rc.delete_rule
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu
                ON tc.constraint_name = kcu.constraint_name
                AND tc.table_schema = kcu.table_schema
            JOIN information_schema.referential_constraints AS rc
                ON rc.constraint_name = tc.constraint_name
                AND rc.constraint_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY'
                AND tc.table_schema = 'public'
                AND kcu.table_name IN ('StorageObject', 'ClientStorageObject', 'File')
                AND kcu.column_name = 'storageObjectTypeId'
            ORDER BY tc.table_name
        `);
        
        constraints.forEach(constraint => {
            console.log(`   ${constraint.table_name}.${constraint.column_name}: ${constraint.delete_rule || 'NO ACTION'}`);
        });
        console.log('');

        // Check if we have any StorageObjectType to test with
        const storageObjectTypes = await prisma.storageObjectType.findMany();
        if (storageObjectTypes.length === 0) {
            console.log('❌ No StorageObjectType found to test with');
            return;
        }

        const testType = storageObjectTypes[0];
        console.log(`📋 Testing with StorageObjectType: ${testType.name} (${testType.id})`);
        console.log('');

        // Check current references
        console.log('🔍 Current references:');
        const storageObjects = await prisma.storageObject.count({
            where: { storageObjectTypeId: testType.id }
        });
        const files = await prisma.file.count({
            where: { storageObjectTypeId: testType.id }
        });
        const clientStorageObjects = await prisma.clientStorageObject.count({
            where: { storageObjectTypeId: testType.id }
        });
        
        console.log(`   StorageObjects: ${storageObjects}`);
        console.log(`   Files: ${files}`);
        console.log(`   ClientStorageObjects: ${clientStorageObjects}`);
        console.log('');

        // Try to delete the StorageObjectType
        console.log('🗑️  Attempting to delete StorageObjectType...');
        try {
            await prisma.storageObjectType.delete({
                where: { id: testType.id }
            });
            console.log('   ✅ Successfully deleted StorageObjectType!');
            
            // Verify that related records were also deleted
            console.log('\n🔍 Verifying CASCADE deletion:');
            const remainingStorageObjects = await prisma.storageObject.count({
                where: { storageObjectTypeId: testType.id }
            });
            const remainingFiles = await prisma.file.count({
                where: { storageObjectTypeId: testType.id }
            });
            const remainingClientStorageObjects = await prisma.clientStorageObject.count({
                where: { storageObjectTypeId: testType.id }
            });
            
            console.log(`   Remaining StorageObjects: ${remainingStorageObjects}`);
            console.log(`   Remaining Files: ${remainingFiles}`);
            console.log(`   Remaining ClientStorageObjects: ${remainingClientStorageObjects}`);
            
            if (remainingStorageObjects === 0 && remainingFiles === 0 && remainingClientStorageObjects === 0) {
                console.log('   ✅ CASCADE DELETE working correctly!');
            } else {
                console.log('   ❌ CASCADE DELETE not working as expected');
            }
            
        } catch (error) {
            console.log(`   ❌ Failed to delete: ${error.message}`);
            console.log('   🔧 You may need to apply the CASCADE DELETE fix first');
        }

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Run the test
testCascadeFix()
    .then(() => {
        console.log('\n✨ Test completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Test failed:', error);
        process.exit(1);
    }); 