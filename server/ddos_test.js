// Comprehensive DDoS Protection Test Suite
const axios = require('axios');

console.log('🛡️  DDoS Protection Test Suite\n');

const BASE_URL = 'http://localhost:3000';
const TEST_IP = '192.168.1.100'; // Simulate different IP

// Test configuration based on security middleware
const RATE_LIMITS = {
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // Updated: 500 requests per window for better UX
    endpoint: '/' // Use root endpoint (public, no auth required)
  },
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes  
    max: 5, // 5 requests per window
    endpoint: '/api/authenticate'
  },
  speedLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    delayAfter: 200, // Updated: Start delaying after 200 requests for better UX
    endpoint: '/'
  }
};

// Helper function to make requests with delay
const makeRequest = async (url, options = {}, delay = 0) => {
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  
  try {
    const response = await axios({
      url,
      method: options.method || 'GET',
      headers: {
        'X-Forwarded-For': options.ip || TEST_IP,
        'User-Agent': options.userAgent || 'DDoS-Test-Bot/1.0',
        'Content-Type': 'application/json',
        ...options.headers
      },
      data: options.data,
      timeout: options.timeout || 10000
    });
    return { success: true, status: response.status, data: response.data };
  } catch (error) {
    return {
      success: false,
      status: error.response?.status || 'TIMEOUT',
      data: error.response?.data || { error: error.message }
    };
  }
};

// Test 1: General Rate Limiting
async function testGeneralRateLimit() {
  console.log('=== Test 1: General Rate Limiting ===');
  console.log(`Testing: ${RATE_LIMITS.general.max} requests in ${RATE_LIMITS.general.windowMs / 1000} seconds`);
  
  let blockedCount = 0;
  let successCount = 0;
  const results = [];
  
  // Use same IP for all requests to test rate limiting properly
  const testIP = '192.168.1.150';
  
  // Send requests rapidly to trigger rate limiting
  for (let i = 1; i <= RATE_LIMITS.general.max + 10; i++) {
    const result = await makeRequest(`${BASE_URL}${RATE_LIMITS.general.endpoint}`, {
      ip: testIP // Use same IP for all requests
    });
    
    results.push({ request: i, ...result });
    
    if (result.status === 429) {
      blockedCount++;
      if (blockedCount === 1) {
        console.log(`✅ Rate limit triggered at request ${i}`);
        console.log(`   Status: ${result.status}`);
        console.log(`   Message: ${result.data.error}`);
      }
    } else if (result.success) {
      successCount++;
    }
    
    // Small delay to avoid overwhelming the server
    if (i % 10 === 0) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  
  console.log(`📊 Results: ${successCount} successful, ${blockedCount} rate-limited\n`);
  return { successCount, blockedCount, results };
}

// Test 2: Authentication Rate Limiting
async function testAuthRateLimit() {
  console.log('=== Test 2: Authentication Rate Limiting ===');
  console.log(`Testing: ${RATE_LIMITS.auth.max} auth attempts in ${RATE_LIMITS.auth.windowMs / 1000} seconds`);
  
  let blockedCount = 0;
  let authAttempts = 0;
  const testIP = '192.168.2.100';
  
  // Send authentication requests to trigger stricter rate limiting
  for (let i = 1; i <= RATE_LIMITS.auth.max + 3; i++) {
    const result = await makeRequest(`${BASE_URL}${RATE_LIMITS.auth.endpoint}`, {
      method: 'POST',
      ip: testIP,
      data: {
        username: `attacker${i}@evil.com`,
        password: `password${i}`
      }
    });
    
    if (result.status === 429) {
      blockedCount++;
      if (blockedCount === 1) {
        console.log(`✅ Auth rate limit triggered at attempt ${i}`);
        console.log(`   Status: ${result.status}`);
        console.log(`   Message: ${result.data.error}`);
      }
    } else {
      authAttempts++;
    }
    
    await new Promise(resolve => setTimeout(resolve, 200)); // Small delay
  }
  
  console.log(`📊 Results: ${authAttempts} auth attempts allowed, ${blockedCount} rate-limited\n`);
  return { authAttempts, blockedCount };
}

// Test 3: Speed Limiting (Request Slowdown)
async function testSpeedLimit() {
  console.log('=== Test 3: Speed Limiting (Request Slowdown) ===');
  console.log(`Testing: Requests should slow down after ${RATE_LIMITS.speedLimit.delayAfter} requests`);
  
  const testIP = '192.168.3.100';
  const timings = [];
  
  // Send requests to trigger speed limiting
  for (let i = 1; i <= 60; i++) {
    const startTime = Date.now();
    
    const result = await makeRequest(`${BASE_URL}${RATE_LIMITS.speedLimit.endpoint}`, {
      ip: testIP
    });
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    timings.push({ request: i, responseTime, status: result.status });
    
    // Log significant delays
    if (responseTime > 1000 && i > RATE_LIMITS.speedLimit.delayAfter) {
      console.log(`⏳ Request ${i}: ${responseTime}ms delay (speed limiting active)`);
    }
    
    if (i % 15 === 0) {
      const avgTime = timings.slice(-5).reduce((sum, t) => sum + t.responseTime, 0) / 5;
      console.log(`📊 Requests ${i-4}-${i}: Average response time ${Math.round(avgTime)}ms`);
    }
  }
  
  const beforeSlowdown = timings.slice(0, RATE_LIMITS.speedLimit.delayAfter).reduce((sum, t) => sum + t.responseTime, 0) / RATE_LIMITS.speedLimit.delayAfter;
  const afterSlowdown = timings.slice(RATE_LIMITS.speedLimit.delayAfter).reduce((sum, t) => sum + t.responseTime, 0) / (timings.length - RATE_LIMITS.speedLimit.delayAfter);
  
  console.log(`📊 Average response time before slowdown: ${Math.round(beforeSlowdown)}ms`);
  console.log(`📊 Average response time after slowdown: ${Math.round(afterSlowdown)}ms`);
  console.log(`✅ Speed limiting ${afterSlowdown > beforeSlowdown * 2 ? 'WORKING' : 'MAY NOT BE WORKING'}\n`);
  
  return { beforeSlowdown, afterSlowdown, timings };
}

// Test 4: Large Request Attack
async function testLargeRequestAttack() {
  console.log('=== Test 4: Large Request Attack ===');
  console.log('Testing: Request size limiting (50MB limit)');
  
  // Create large payload (simulate file upload attack)
  const largePayload = 'A'.repeat(60 * 1024 * 1024); // 60MB payload
  
  const result = await makeRequest(`${BASE_URL}/api/authenticate`, {
    method: 'POST',
    ip: '192.168.4.100',
    data: { 
      username: 'attacker@evil.com',
      password: 'password',
      maliciousData: largePayload
    }
  });
  
  if (result.status === 413) {
    console.log('✅ Large request correctly blocked');
    console.log(`   Status: ${result.status}`);
    console.log(`   Message: ${result.data.error}`);
  } else {
    console.log('❌ Large request was not blocked');
    console.log(`   Status: ${result.status}`);
  }
  
  console.log('');
  return result;
}

// Test 5: WAF Input Validation
async function testWAFProtection() {
  console.log('=== Test 5: WAF (Web Application Firewall) Protection ===');
  console.log('Testing: SQL Injection and XSS protection');
  
  const maliciousPayloads = [
    {
      name: 'SQL Injection',
      payload: { username: "admin'; DROP TABLE users; --", password: 'password' }
    },
    {
      name: 'XSS Attack',
      payload: { username: '<script>alert("XSS")</script>', password: 'password' }
    },
    {
      name: 'Path Traversal',
      payload: { username: '../../etc/passwd', password: 'password' }
    },
    {
      name: 'Command Injection',
      payload: { username: 'admin"; rm -rf / #', password: 'password' }
    }
  ];
  
  let blockedAttacks = 0;
  
  for (const attack of maliciousPayloads) {
    const result = await makeRequest(`${BASE_URL}/api/authenticate`, {
      method: 'POST',
      ip: '192.168.5.100',
      data: attack.payload
    });
    
    if (result.status === 400 && result.data.error === 'Malicious content detected') {
      console.log(`✅ ${attack.name}: Correctly blocked`);
      blockedAttacks++;
    } else {
      console.log(`❌ ${attack.name}: Not blocked (Status: ${result.status})`);
    }
  }
  
  console.log(`📊 WAF Protection: ${blockedAttacks}/${maliciousPayloads.length} attacks blocked\n`);
  return { blockedAttacks, totalAttacks: maliciousPayloads.length };
}

// Test 6: Distributed Attack Simulation
async function testDistributedAttack() {
  console.log('=== Test 6: Distributed Attack Simulation ===');
  console.log('Testing: Multiple IPs attacking simultaneously');
  
  const attackIPs = [];
  for (let i = 1; i <= 20; i++) {
    attackIPs.push(`192.168.${Math.floor(i / 10) + 10}.${i % 256}`);
  }
  
  const promises = [];
  let totalRequests = 0;
  let blockedRequests = 0;
  
  // Simulate distributed attack from multiple IPs
  for (const ip of attackIPs) {
    for (let i = 0; i < 10; i++) {
      totalRequests++;
      promises.push(
        makeRequest(`${BASE_URL}/api/authenticate`, {
          method: 'POST',
          ip: ip,
          data: { username: `bot${i}@${ip}`, password: 'password123' }
        })
      );
    }
  }
  
  console.log(`🚀 Launching ${totalRequests} requests from ${attackIPs.length} different IPs...`);
  
  const results = await Promise.all(promises);
  
  results.forEach(result => {
    if (result.status === 429) {
      blockedRequests++;
    }
  });
  
  console.log(`📊 Distributed Attack Results:`);
  console.log(`   Total requests: ${totalRequests}`);
  console.log(`   Blocked by rate limiting: ${blockedRequests}`);
  console.log(`   Success rate for attacker: ${Math.round(((totalRequests - blockedRequests) / totalRequests) * 100)}%`);
  console.log('');
  
  return { totalRequests, blockedRequests };
}

// Main test runner
async function runDDoSTests() {
  console.log('🔒 Starting Comprehensive DDoS Protection Tests...\n');
  
  // Check if server is running
  try {
    await axios.get(BASE_URL);
    console.log('✅ Server is running\n');
  } catch (error) {
    console.log('❌ Server is not running. Please start it with: npm run dev\n');
    return;
  }
  
  const results = {};
  
  try {
    // Run all tests
    results.generalRateLimit = await testGeneralRateLimit();
    results.authRateLimit = await testAuthRateLimit();
    results.speedLimit = await testSpeedLimit();
    results.largeRequest = await testLargeRequestAttack();
    results.wafProtection = await testWAFProtection();
    results.distributedAttack = await testDistributedAttack();
    
    // Summary
    console.log('=== 📋 DDOS PROTECTION SUMMARY ===');
    console.log(`✅ General Rate Limiting: ${results.generalRateLimit.blockedCount > 0 ? 'WORKING' : 'NOT WORKING'}`);
    console.log(`✅ Auth Rate Limiting: ${results.authRateLimit.blockedCount > 0 ? 'WORKING' : 'NOT WORKING'}`);
    console.log(`✅ Speed Limiting: ${results.speedLimit.afterSlowdown > results.speedLimit.beforeSlowdown * 1.5 ? 'WORKING' : 'NEEDS REVIEW'}`);
    console.log(`✅ Request Size Limiting: ${results.largeRequest.status === 413 ? 'WORKING' : 'NOT WORKING'}`);
    console.log(`✅ WAF Protection: ${results.wafProtection.blockedAttacks}/${results.wafProtection.totalAttacks} attacks blocked`);
    console.log(`✅ Distributed Attack Defense: ${Math.round((results.distributedAttack.blockedRequests / results.distributedAttack.totalRequests) * 100)}% blocked`);
    
    const totalProtections = 6;
    let workingProtections = 0;
    
    if (results.generalRateLimit.blockedCount > 0) workingProtections++;
    if (results.authRateLimit.blockedCount > 0) workingProtections++;
    if (results.speedLimit.afterSlowdown > results.speedLimit.beforeSlowdown * 1.5) workingProtections++;
    if (results.largeRequest.status === 413) workingProtections++;
    if (results.wafProtection.blockedAttacks === results.wafProtection.totalAttacks) workingProtections++;
    if (results.distributedAttack.blockedRequests > 0) workingProtections++;
    
    console.log(`\n🛡️  Overall DDoS Protection Score: ${workingProtections}/${totalProtections} (${Math.round((workingProtections/totalProtections) * 100)}%)`);
    
    if (workingProtections >= 5) {
      console.log('🎉 Excellent! Your DDoS protection is working well.');
    } else if (workingProtections >= 3) {
      console.log('⚠️  Good protection, but some areas need improvement.');
    } else {
      console.log('🚨 Critical: DDoS protection needs immediate attention!');
    }
    
  } catch (error) {
    console.error('❌ Test suite failed:', error.message);
  }
}

// Run the tests
runDDoSTests().catch(console.error);
