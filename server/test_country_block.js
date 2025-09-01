const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:3000';
const TEST_ENDPOINT = '/api/storageObjectTypes';

// Test IPs from different countries
const TEST_IPS = {
  'US': '8.8.8.8',        // Google DNS (US)
  'RU': '31.13.31.13',    // Russian IP range
  'VN': '103.1.1.1',      // Vietnamese IP range
  'PK': '103.1.1.1',      // Pakistani IP range
  'SY': '5.1.1.1',        // Syrian IP range
  'MN': '103.1.1.1',      // Mongolian IP range
  'LOCAL': '127.0.0.1'    // Localhost
};

async function testCountryBlock() {
  console.log('🧪 Testing Country Blocking...\n');

  for (const [country, ip] of Object.entries(TEST_IPS)) {
    try {
      console.log(`Testing ${country} (IP: ${ip})...`);
      
      const response = await axios.get(`${BASE_URL}${TEST_ENDPOINT}`, {
        headers: {
          'X-Forwarded-For': ip,
          'bypass_token': 'false' // Disable bypass for testing
        },
        timeout: 10000
      });

      if (response.status === 200) {
        console.log(`✅ ${country}: Access allowed`);
      } else {
        console.log(`❓ ${country}: Unexpected status ${response.status}`);
      }
    } catch (error) {
      if (error.response && error.response.status === 403) {
        const errorData = error.response.data;
        if (errorData.code === 'COUNTRY_BLOCKED') {
          console.log(`🚫 ${country}: Correctly blocked (Country: ${country})`);
        } else {
          console.log(`❌ ${country}: Blocked but wrong error code: ${errorData.code}`);
        }
      } else {
        console.log(`❌ ${country}: Error - ${error.message}`);
      }
    }
  }

  console.log('\n📊 Test Summary:');
  console.log('- Countries that should be blocked: RU, VN, PK, SY, MN');
  console.log('- Countries that should be allowed: US, LOCAL');
  console.log('- Check the logs above to verify blocking behavior');
}

// Test with bypass token (should allow all)
async function testBypass() {
  console.log('\n🔓 Testing Bypass Token...\n');

  try {
    const response = await axios.get(`${BASE_URL}${TEST_ENDPOINT}`, {
      headers: {
        'X-Forwarded-For': '31.13.31.13', // Russian IP
        'bypass_token': 'true' // Enable bypass
      },
      timeout: 10000
    });

    if (response.status === 200) {
      console.log('✅ Bypass token working correctly - Russian IP allowed');
    } else {
      console.log(`❌ Bypass token not working - Status: ${response.status}`);
    }
  } catch (error) {
    console.log(`❌ Bypass token test failed: ${error.message}`);
  }
}

// Run tests
async function runTests() {
  try {
    await testCountryBlock();
    await testBypass();
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${BASE_URL}`, { timeout: 5000 });
    console.log('✅ Server is running');
    return true;
  } catch (error) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   npm run dev');
    return false;
  }
}

// Main execution
async function main() {
  console.log('🌍 Country Blocking Test Suite\n');
  
  const serverRunning = await checkServer();
  if (!serverRunning) {
    return;
  }

  await runTests();
  
  console.log('\n📝 Notes:');
  console.log('- This test uses X-Forwarded-For header to simulate different IPs');
  console.log('- In production, the real client IP will be used');
  console.log('- The GeoIP service may have rate limits');
  console.log('- Some IPs may be cached, so results may vary on repeated tests');
}

main().catch(console.error);
