const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testVersioning() {
    console.log('🧪 Testing Versioning Function...\n');

    try {
        // Test 1: Check if versioning function exists
        console.log('1️⃣ Checking if versioning function exists...');
        const functionCheck = await prisma.$queryRaw`
            SELECT routine_name, routine_type, data_type
            FROM information_schema.routines 
            WHERE routine_name = 'versioning'
        `;
        
        if (functionCheck.length === 0) {
            console.log('❌ Versioning function does not exist!');
            console.log('You need to run the migration that creates the versioning function.');
            return;
        }
        
        console.log('✅ Function exists:', functionCheck[0]);
        console.log('');

        // Test 2: Check if triggers exist on some tables
        console.log('2️⃣ Checking if triggers exist on tables...');
        const triggerCheck = await prisma.$queryRaw`
            SELECT 
                trigger_name,
                event_object_table,
                action_statement
            FROM information_schema.triggers 
            WHERE trigger_name LIKE '%versioning%'
            ORDER BY event_object_table
        `;
        
        if (triggerCheck.length === 0) {
            console.log('❌ No versioning triggers found!');
        } else {
            console.log('✅ Found versioning triggers:');
            triggerCheck.forEach(trigger => {
                console.log(`   - ${trigger.trigger_name} on ${trigger.event_object_table}`);
            });
        }
        console.log('');

        // Test 3: Check if history tables exist
        console.log('3️⃣ Checking if history tables exist...');
        const historyTables = await prisma.$queryRaw`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_name LIKE '%History' 
            AND table_schema = 'public'
            ORDER BY table_name
        `;
        
        if (historyTables.length === 0) {
            console.log('❌ No history tables found!');
        } else {
            console.log('✅ Found history tables:');
            historyTables.forEach(table => {
                console.log(`   - ${table.table_name}`);
            });
        }
        console.log('');

        // Test 4: Check if sys_period columns exist
        console.log('4️⃣ Checking if sys_period columns exist...');
        const sysPeriodColumns = await prisma.$queryRaw`
            SELECT 
                table_name,
                column_name,
                data_type
            FROM information_schema.columns 
            WHERE column_name = 'sys_period' 
            AND table_schema = 'public'
            ORDER BY table_name
        `;
        
        if (sysPeriodColumns.length === 0) {
            console.log('❌ No sys_period columns found!');
        } else {
            console.log('✅ Found sys_period columns:');
            sysPeriodColumns.forEach(col => {
                console.log(`   - ${col.table_name}.${col.column_name} (${col.data_type})`);
            });
        }

        console.log('\n🎉 Versioning system check completed!');
        
        if (functionCheck.length > 0 && triggerCheck.length > 0 && historyTables.length > 0 && sysPeriodColumns.length > 0) {
            console.log('✅ All components are in place! The versioning system should be working.');
        } else {
            console.log('⚠️ Some components are missing. You may need to run migrations.');
        }

    } catch (error) {
        console.error('❌ Error testing versioning function:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Run the test
testVersioning()
    .then(() => {
        console.log('\n✨ Test completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Test failed:', error);
        process.exit(1);
    }); 