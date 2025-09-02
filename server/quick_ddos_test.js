// Quick DDoS Protection Test
const axios = require('axios');

console.log('⚡ Quick DDoS Protection Test\n');

const BASE_URL = 'http://localhost:3000';

async function quickDDoSTest() {
  try {
    // Check if server is running
    await axios.get(BASE_URL);
    console.log('✅ Server is running\n');
  } catch (error) {
    console.log('❌ Server is not running. Please start it with: npm run dev');
    return;
  }

  console.log('🚀 Testing rate limiting with rapid requests...\n');

  let successCount = 0;
  let rateLimitedCount = 0;
  let errorCount = 0;

  // Send 20 rapid requests to test rate limiting
  for (let i = 1; i <= 20; i++) {
    try {
      const response = await axios.post(`${BASE_URL}/api/authenticate`, {
        username: `test${i}@example.com`,
        password: 'testpassword'
      }, {
        headers: {
          'X-Forwarded-For': '192.168.100.50' // Simulate same IP
        },
        timeout: 5000
      });
      
      successCount++;
      console.log(`Request ${i}: ✅ Allowed (${response.status})`);
      
    } catch (error) {
      if (error.response?.status === 429) {
        rateLimitedCount++;
        console.log(`Request ${i}: 🛑 Rate Limited (429) - ${error.response.data.error}`);
        
        // Stop after detecting rate limiting
        if (rateLimitedCount >= 3) {
          console.log('\n✅ Rate limiting detected! Stopping test.\n');
          break;
        }
      } else if (error.response?.status === 400) {
        successCount++;
        console.log(`Request ${i}: ✅ Reached auth (400) - Rate limit passed`);
      } else {
        errorCount++;
        console.log(`Request ${i}: ❌ Error (${error.response?.status || 'TIMEOUT'})`);
      }
    }

    // Small delay to avoid overwhelming
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('📊 RESULTS:');
  console.log(`   Successful requests: ${successCount}`);
  console.log(`   Rate limited: ${rateLimitedCount}`);
  console.log(`   Errors: ${errorCount}`);

  if (rateLimitedCount > 0) {
    console.log('\n🎉 SUCCESS: DDoS protection (rate limiting) is WORKING!');
    console.log('   Your server is protected against rapid request attacks.');
  } else if (successCount > 10) {
    console.log('\n⚠️  WARNING: No rate limiting detected.');
    console.log('   Your server may be vulnerable to DDoS attacks.');
    console.log('   Check if rate limiting middleware is properly configured.');
  } else {
    console.log('\n❓ UNCLEAR: Test results are inconclusive.');
    console.log('   Server may be experiencing other issues.');
  }

  // Test malicious input
  console.log('\n🛡️  Testing WAF protection...');
  
  try {
    const response = await axios.post(`${BASE_URL}/api/authenticate`, {
      username: "admin'; DROP TABLE users; --",
      password: '<script>alert("xss")</script>'
    }, {
      headers: {
        'X-Forwarded-For': '192.168.100.51'
      },
      timeout: 5000
    });
    
    console.log('❌ WAF: Malicious input was NOT blocked');
  } catch (error) {
    if (error.response?.status === 400 && error.response.data.error === 'Malicious content detected') {
      console.log('✅ WAF: Malicious input correctly blocked');
    } else {
      console.log(`❓ WAF: Unexpected response (${error.response?.status})`);
    }
  }
}

quickDDoSTest().catch(console.error);
