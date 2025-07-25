const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const API_URL = `${BASE_URL}/api`;

async function testPasswordValidation() {
  console.log('🧪 Testing WAF Password Validation Fix\n');
  
  const testPasswords = [
    '#Tg.P2l;wz5vPY',        // The password that was blocked
    'P@ssw0rd123!',          // Common special chars
    'MyP@ss;word#2024',      // Contains semicolon
    'Secure*Pass&123',       // Multiple special chars
    'Test"Quote\'Pass',      // Contains quotes
    '<script>alert(1)</script>', // Should still be blocked (XSS)
    'password\' OR 1=1 --',  // Should still be blocked (SQL injection in password)
  ];
  
  for (const password of testPasswords) {
    try {
      console.log(`Testing password: ${password.substring(0, 10)}...`);
      
      const response = await axios.patch(`${API_URL}/users/test-user-id`, {
        username: 'testuser',
        email: 'test@example.com',
        password: password,
        role: 'CLIENT'
      }, { 
        timeout: 5000,
        headers: { 'Content-Type': 'application/json' }
      });
      
      console.log(`✅ Password accepted (${response.status})\n`);
    } catch (error) {
      if (error.response && error.response.status === 400 && 
          error.response.data.error === 'Malicious content detected') {
        console.log(`❌ Password blocked by WAF\n`);
      } else if (error.response && error.response.status === 404) {
        console.log(`✅ Password passed WAF (got 404 - user not found, which is expected)\n`);
      } else {
        console.log(`⚠️  Other error: ${error.response?.status || error.message}\n`);
      }
    }
  }
  
  console.log('🎉 Password validation test complete!');
}

if (require.main === module) {
  testPasswordValidation().catch(console.error);
}

module.exports = { testPasswordValidation }; 