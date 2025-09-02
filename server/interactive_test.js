// Interactive test for country blocking
const axios = require('axios');

const TEST_CASES = [
  {
    name: 'Russian IP (should be BLOCKED)',
    ip: '31.13.31.13',
    country: 'Russia',
    expectedBlocked: true
  },
  {
    name: 'US IP (should be ALLOWED)', 
    ip: '8.8.8.8',
    country: 'United States',
    expectedBlocked: false
  },
  {
    name: 'Vietnamese IP (should be BLOCKED)',
    ip: '103.1.1.1',
    country: 'Vietnam', 
    expectedBlocked: true
  },
  {
    name: 'Another Russian IP (should be BLOCKED)',
    ip: '31.15.1.1',
    country: 'Russia',
    expectedBlocked: true
  },
  {
    name: 'Localhost (should be ALLOWED)',
    ip: '127.0.0.1',
    country: 'Localhost',
    expectedBlocked: false
  }
];

async function runInteractiveTest() {
  console.log('🧪 Interactive Country Blocking Test\n');
  
  // Check if server is running
  try {
    await axios.get('http://localhost:3000');
    console.log('✅ Server is running\n');
  } catch (error) {
    console.log('❌ Server is not running. Please start it with: npm run dev\n');
    return;
  }

  let passedTests = 0;
  let totalTests = TEST_CASES.length;

  for (const testCase of TEST_CASES) {
    console.log(`Testing: ${testCase.name}`);
    console.log(`IP: ${testCase.ip} (${testCase.country})`);
    
    try {
      const response = await axios.post('http://localhost:3000/api/authenticate', {
        username: 'test@example.com',
        password: 'testpassword'
      }, {
        headers: {
          'X-Forwarded-For': testCase.ip
        },
        timeout: 5000
      });
      
      // If we get here, the request was allowed
      if (testCase.expectedBlocked) {
        console.log('❌ FAILED: IP was allowed but should be blocked');
      } else {
        console.log('✅ PASSED: IP was correctly allowed');
        passedTests++;
      }
      console.log(`   Status: ${response.status}\n`);
      
    } catch (error) {
      if (error.response?.status === 403) {
        // IP was blocked
        if (testCase.expectedBlocked) {
          console.log('✅ PASSED: IP was correctly blocked');
          console.log(`   Status: ${error.response.status}`);
          console.log(`   Error: ${error.response.data.error}`);
          passedTests++;
        } else {
          console.log('❌ FAILED: IP was blocked but should be allowed');
          console.log(`   Status: ${error.response.status}`);
        }
      } else if (error.response?.status === 400) {
        // Reached authentication (country blocking passed)
        if (!testCase.expectedBlocked) {
          console.log('✅ PASSED: IP reached authentication (country blocking passed)');
          console.log(`   Status: ${error.response.status}`);
          passedTests++;
        } else {
          console.log('❌ FAILED: IP reached auth but should be blocked at country level');
          console.log(`   Status: ${error.response.status}`);
        }
      } else {
        console.log('❌ UNEXPECTED ERROR:', error.message);
      }
      console.log('');
    }
  }

  // Test bypass functionality
  console.log('🔓 Testing Bypass Token...');
  try {
    const response = await axios.post('http://localhost:3000/api/authenticate', {
      username: 'test@example.com',
      password: 'testpassword'
    }, {
      headers: {
        'X-Forwarded-For': '31.13.31.13', // Russian IP
        'bypass_token': 'true'
      },
      timeout: 5000
    });
    console.log('✅ PASSED: Bypass token allowed blocked IP through');
    passedTests++;
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ PASSED: Bypass token worked (reached auth)');
      passedTests++;
    } else if (error.response?.status === 403) {
      console.log('❌ FAILED: Bypass token did not work');
    } else {
      console.log('❌ UNEXPECTED ERROR:', error.message);
    }
  }
  totalTests++; // Include bypass test

  console.log('\n=== RESULTS ===');
  console.log(`Passed: ${passedTests}/${totalTests}`);
  console.log(`Success Rate: ${Math.round((passedTests/totalTests) * 100)}%`);
  
  if (passedTests === totalTests) {
    console.log('🎉 ALL TESTS PASSED! Country blocking is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the results above.');
  }
}

runInteractiveTest().catch(console.error);
