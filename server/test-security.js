const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const API_URL = `${BASE_URL}/api`;

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testName) {
  log(`\n${'='.repeat(50)}`, 'blue');
  log(`🧪 Testing: ${testName}`, 'bold');
  log(`${'='.repeat(50)}`, 'blue');
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Test 1: WAF - SQL Injection Detection
async function testWAF() {
  logTest('Web Application Firewall (WAF)');
  
  const maliciousPayloads = [
    {
      name: 'SQL Injection',
      payload: { username: "admin'; DROP TABLE users; --", password: "password" }
    },
    {
      name: 'XSS Attack',
      payload: { username: "<script>alert('XSS')</script>", password: "password" }
    },
    {
      name: 'Path Traversal',
      payload: { file: "../../etc/passwd" }
    }
  ];

  for (const test of maliciousPayloads) {
    try {
      log(`\n🔍 Testing ${test.name}...`, 'yellow');
      const response = await axios.post(`${API_URL}/authenticate`, test.payload, {
        timeout: 5000
      });
      log(`❌ ${test.name}: Should have been blocked but got status ${response.status}`, 'red');
    } catch (error) {
      if (error.response && error.response.status === 400) {
        log(`✅ ${test.name}: Correctly blocked (400)`, 'green');
      } else {
        log(`⚠️  ${test.name}: Unexpected error - ${error.message}`, 'yellow');
      }
    }
  }
}

// Test 2: Rate Limiting (DDoS Protection)
async function testRateLimiting() {
  logTest('Rate Limiting (DDoS Protection)');
  
  log('🔍 Testing general rate limiting (100 requests in 15 minutes)...', 'yellow');
  
  let successCount = 0;
  let blockedCount = 0;
  
  // Test with 20 rapid requests (should be fine)
  for (let i = 1; i <= 20; i++) {
    try {
      const response = await axios.get(`${BASE_URL}/`, { timeout: 5000 });
      if (response.status === 200) {
        successCount++;
      }
    } catch (error) {
      if (error.response && error.response.status === 429) {
        blockedCount++;
        log(`🛑 Request ${i}: Rate limited (429)`, 'yellow');
      } else {
        log(`❌ Request ${i}: Error - ${error.message}`, 'red');
      }
    }
    
    // Small delay to avoid overwhelming
    if (i % 5 === 0) {
      await sleep(100);
    }
  }
  
  log(`📊 General Rate Limit Results:`, 'blue');
  log(`   ✅ Successful requests: ${successCount}`, 'green');
  log(`   🛑 Rate limited: ${blockedCount}`, 'yellow');
}

// Test 3: Authentication Rate Limiting
async function testAuthRateLimiting() {
  logTest('Authentication Rate Limiting');
  
  log('🔍 Testing auth rate limiting (5 attempts in 15 minutes)...', 'yellow');
  
  let successCount = 0;
  let blockedCount = 0;
  
  // Test with 8 auth attempts (should block after 5)
  for (let i = 1; i <= 8; i++) {
    try {
      const response = await axios.post(`${API_URL}/authenticate`, {
        username: 'testuser',
        password: 'wrongpassword'
      }, { timeout: 5000 });
      
      successCount++;
      log(`📝 Auth attempt ${i}: Got response (${response.status})`, 'blue');
    } catch (error) {
      if (error.response && error.response.status === 429) {
        blockedCount++;
        log(`🛑 Auth attempt ${i}: Rate limited (429)`, 'yellow');
      } else if (error.response && error.response.status === 401) {
        successCount++;
        log(`🔑 Auth attempt ${i}: Authentication failed but not rate limited (401)`, 'blue');
      } else {
        log(`❌ Auth attempt ${i}: Error - ${error.message}`, 'red');
      }
    }
    
    await sleep(200); // Small delay between attempts
  }
  
  log(`📊 Auth Rate Limit Results:`, 'blue');
  log(`   ✅ Requests processed: ${successCount}`, 'green');
  log(`   🛑 Rate limited: ${blockedCount}`, 'yellow');
  log(`   Expected: First 5 should be processed, rest should be rate limited`, 'blue');
}

// Test 4: Security Headers
async function testSecurityHeaders() {
  logTest('Security Headers');
  
  try {
    log('🔍 Testing security headers...', 'yellow');
    const response = await axios.get(`${BASE_URL}/`, { timeout: 5000 });
    
    const securityHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '0',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'Referrer-Policy': 'same-origin'
    };
    
    log(`📊 Security Headers Check:`, 'blue');
    for (const [header, expectedValue] of Object.entries(securityHeaders)) {
      const actualValue = response.headers[header.toLowerCase()];
      if (actualValue) {
        log(`   ✅ ${header}: ${actualValue}`, 'green');
      } else {
        log(`   ❌ ${header}: Missing`, 'red');
      }
    }
    
    // Check Content Security Policy
    const csp = response.headers['content-security-policy'];
    if (csp) {
      log(`   ✅ Content-Security-Policy: Present`, 'green');
      log(`      ${csp}`, 'blue');
    } else {
      log(`   ❌ Content-Security-Policy: Missing`, 'red');
    }
    
  } catch (error) {
    log(`❌ Failed to test security headers: ${error.message}`, 'red');
  }
}

// Test 5: Large Request (Request Size Limiting)
async function testRequestSizeLimit() {
  logTest('Request Size Limiting');
  
  try {
    log('🔍 Testing request size limits...', 'yellow');
    
    // Create a large payload (1MB of data)
    const largeData = 'A'.repeat(1024 * 1024);
    const largePayload = { data: largeData };
    
    const response = await axios.post(`${API_URL}/authenticate`, largePayload, {
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' }
    });
    
    log(`❌ Large request should have been blocked but got status ${response.status}`, 'red');
  } catch (error) {
    if (error.response && error.response.status === 413) {
      log(`✅ Large request correctly blocked (413 - Payload Too Large)`, 'green');
    } else if (error.code === 'ECONNABORTED') {
      log(`⚠️  Request timed out (might be size limited by server)`, 'yellow');
    } else {
      log(`⚠️  Unexpected error: ${error.message}`, 'yellow');
    }
  }
}

// Main test runner
async function runAllTests() {
  log(`${'🛡️  SECURITY TESTING SUITE'.center(60)}`, 'bold');
  log(`${'='.repeat(60)}`, 'blue');
  log(`Testing server: ${BASE_URL}`, 'blue');
  log(`Make sure your server is running before starting tests!`, 'yellow');
  
  // Wait a moment for user to read
  await sleep(2000);
  
  try {
    // Check if server is running
    await axios.get(BASE_URL, { timeout: 5000 });
    log(`✅ Server is running and accessible`, 'green');
  } catch (error) {
    log(`❌ Cannot connect to server at ${BASE_URL}`, 'red');
    log(`Please start your server with: npm run dev`, 'yellow');
    return;
  }
  
  // Run all tests
  await testSecurityHeaders();
  await testWAF();
  await testRequestSizeLimit();
  await testRateLimiting();
  await testAuthRateLimiting();
  
  // Final summary
  log(`\n${'🎉 TESTING COMPLETE'.center(60)}`, 'bold');
  log(`${'='.repeat(60)}`, 'blue');
  log(`Check the results above to verify your security features are working.`, 'green');
  log(`Note: Some rate limiting tests may take time to reset between runs.`, 'yellow');
}

// String center extension
String.prototype.center = function(width) {
  const padding = Math.max(0, width - this.length);
  const left = Math.floor(padding / 2);
  const right = padding - left;
  return ' '.repeat(left) + this + ' '.repeat(right);
};

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = {
  testWAF,
  testRateLimiting,
  testAuthRateLimiting,
  testSecurityHeaders,
  testRequestSizeLimit,
  runAllTests
}; 