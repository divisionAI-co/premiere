const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function analyzePancaIssue() {
    console.log('🔍 Analyzing Panca Object Type Issue...\n');

    try {
        // Step 1: Find the Panca object type
        console.log('1️⃣ Finding Panca object type...');
        const pancaType = await prisma.storageObjectType.findFirst({
            where: { name: 'Panca' }
        });

        if (!pancaType) {
            console.log('❌ Panca object type not found in current database');
            return;
        }

        console.log('✅ Found Panca object type:', pancaType.id);
        console.log('   Name:', pancaType.name);
        console.log('   EAN Code:', pancaType.eanCode);
        console.log('');

        // Step 2: Check StorageObject relationships
        console.log('2️⃣ Checking StorageObject relationships...');
        const storageObjects = await prisma.storageObject.findMany({
            where: { storageObjectTypeId: pancaType.id },
            select: { id: true, name: true, department: { select: { name: true } } }
        });

        console.log(`Found ${storageObjects.length} StorageObjects with Panca type:`);
        storageObjects.forEach(obj => {
            console.log(`   - ${obj.name} (Department: ${obj.department.name})`);
        });
        console.log('');

        // Step 3: Check ClientStorageObject relationships
        console.log('3️⃣ Checking ClientStorageObject relationships...');
        const clientStorageObjects = await prisma.clientStorageObject.findMany({
            where: { storageObjectTypeId: pancaType.id },
            select: { 
                id: true, 
                name: true, 
                department: { select: { name: true } },
                warehouse: { select: { name: true } }
            }
        });

        console.log(`Found ${clientStorageObjects.length} ClientStorageObjects with Panca type:`);
        clientStorageObjects.forEach(obj => {
            console.log(`   - ${obj.name} (Department: ${obj.department.name}, Warehouse: ${obj.warehouse.name})`);
        });
        console.log('');

        // Step 4: Check File relationships
        console.log('4️⃣ Checking File relationships...');
        const files = await prisma.file.findMany({
            where: { storageObjectTypeId: pancaType.id },
            select: { id: true, path: true }
        });

        console.log(`Found ${files.length} Files with Panca type:`);
        files.forEach(file => {
            console.log(`   - ${file.path}`);
        });
        console.log('');

        // Step 5: Check history tables
        console.log('5️⃣ Checking history tables...');
        const storageObjectHistory = await prisma.$queryRaw`
            SELECT COUNT(*) as count FROM "StorageObjectHistory" WHERE "storageObjectTypeId" = ${pancaType.id}
        `;
        
        const clientStorageObjectHistory = await prisma.$queryRaw`
            SELECT COUNT(*) as count FROM "ClientStorageObjectHistory" WHERE "storageObjectTypeId" = ${pancaType.id}
        `;

        console.log(`History records:`);
        console.log(`   StorageObjectHistory: ${storageObjectHistory[0].count}`);
        console.log(`   ClientStorageObjectHistory: ${clientStorageObjectHistory[0].count}`);
        console.log('');

        // Step 6: Summary and recommendations
        console.log('6️⃣ Summary and Issue Analysis...');
        
        const totalRelationships = storageObjects.length + clientStorageObjects.length + files.length;
        
        if (totalRelationships === 0) {
            console.log('✅ No relationships found - Panca should be deletable');
            console.log('❌ But deletion fails - this suggests a bug in the delete function');
            console.log('');
            console.log('🔧 The issue is in the deleteStorageObjectTypeById function:');
            console.log('   - It only checks StorageObject relationships');
            console.log('   - It does NOT check ClientStorageObject relationships');
            console.log('   - It does NOT check File relationships');
            console.log('');
            console.log('💡 Fix needed: Update the delete function to check all relationships');
        } else {
            console.log(`❌ Found ${totalRelationships} relationships preventing deletion:`);
            console.log(`   - StorageObjects: ${storageObjects.length}`);
            console.log(`   - ClientStorageObjects: ${clientStorageObjects.length}`);
            console.log(`   - Files: ${files.length}`);
            console.log('');
            console.log('💡 These relationships need to be removed before deletion');
        }

        // Step 7: Test the current delete function logic
        console.log('7️⃣ Testing current delete function logic...');
        const objectsWithType = await prisma.storageObject.count({ 
            where: { storageObjectTypeId: pancaType.id } 
        });
        
        console.log(`Current delete function check: ${objectsWithType} StorageObjects found`);
        console.log(`This would ${objectsWithType > 0 ? 'prevent' : 'allow'} deletion`);
        console.log('');

        // Step 8: Show what the frontend should display
        console.log('8️⃣ Frontend Display Analysis...');
        console.log('The frontend shows "no instances" because it likely only counts StorageObjects');
        console.log('But the deletion fails because ClientStorageObjects are not checked');
        console.log('');

    } catch (error) {
        console.error('❌ Error analyzing Panca issue:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Run the analysis
analyzePancaIssue()
    .then(() => {
        console.log('\n✨ Analysis completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Analysis failed:', error);
        process.exit(1);
    }); 