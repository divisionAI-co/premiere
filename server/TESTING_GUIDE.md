# Security Testing Guide

## 🚀 Quick Start

### 1. Start Your Server
```bash
cd server
npm run dev
```

### 2. Install Testing Dependencies
```bash
cd server
npm install axios --save-dev
```

### 3. Run Automated Tests
```bash
cd server
node test-security.js
```

## 🧪 Manual Testing Commands

### Test 1: WAF (Web Application Firewall)

#### SQL Injection Test
```bash
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -d '{"username":"admin; DROP TABLE users; --","password":"test"}'
```
**Expected Result**: `400 Bad Request` with "Malicious content detected"

#### XSS Attack Test
```bash
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -d '{"username":"<script>alert(1)</script>","password":"test"}'
```
**Expected Result**: `400 Bad Request` with "Malicious content detected"

#### Path Traversal Test
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"file":"../../etc/passwd"}'
```
**Expected Result**: `400 Bad Request` with "Malicious content detected"

### Test 2: Rate Limiting (DDoS Protection)

#### General Rate Limiting Test
```bash
# Test general rate limiting (100 requests per 15 minutes)
for i in {1..105}; do
  echo "Request $i:"
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  sleep 0.1
done
```
**Expected Result**: First 100 should return `200`, rest should return `429`

#### Authentication Rate Limiting Test
```bash
# Test auth rate limiting (5 attempts per 15 minutes)
for i in {1..8}; do
  echo "Auth attempt $i:"
  curl -X POST http://localhost:3000/api/authenticate \
    -H "Content-Type: application/json" \
    -d '{"username":"test","password":"wrong"}' \
    -s -o /dev/null -w "%{http_code}\n"
  sleep 0.5
done
```
**Expected Result**: First 5 should return `401` (auth failed), rest should return `429` (rate limited)

### Test 3: Security Headers

#### Check Security Headers
```bash
curl -I http://localhost:3000/
```
**Expected Headers**:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `Content-Security-Policy: default-src 'self'...`
- `Referrer-Policy: same-origin`

### Test 4: IP Allowlisting

#### Enable IP Allowlisting (in .env)
```env
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=127.0.0.1,::1
```

#### Test from Allowed IP
```bash
curl http://localhost:3000/
```
**Expected Result**: `200 OK`

#### Simulate Blocked IP (manually change ALLOWED_IPS to exclude your IP)
```env
ALLOWED_IPS=192.168.999.999
```
**Expected Result**: `403 Forbidden` with "Access denied"

### Test 5: Request Size Limiting

#### Test Large Request
```bash
# Create a large JSON payload (adjust size as needed)
python3 -c "
import requests
import json
large_data = 'A' * (1024 * 1024)  # 1MB of data
payload = {'data': large_data}
try:
    response = requests.post('http://localhost:3000/api/authenticate', 
                           json=payload, timeout=10)
    print(f'Response: {response.status_code}')
except requests.exceptions.RequestException as e:
    print(f'Error: {e}')
"
```
**Expected Result**: `413 Payload Too Large` or connection error

## 🔧 Browser Testing

### Test Security Headers in Browser
1. Open browser developer tools
2. Go to `http://localhost:3000`
3. Check Network tab → Response Headers
4. Verify security headers are present

### Test CSP (Content Security Policy)
1. Try to inject inline script in browser console:
```javascript
const script = document.createElement('script');
script.innerHTML = 'alert("XSS Test")';
document.head.appendChild(script);
```
**Expected Result**: CSP should block the script execution

## 📊 Monitoring Security Events

### Check Server Logs
Your server will log security events like:
```
[SECURITY] 2024-01-01T12:00:00.000Z - IP: 127.0.0.1 - POST /api/authenticate - UA: curl/7.68.0
Blocked request from IP: 192.168.1.100
Blocked malicious request from IP: 127.0.0.1
```

### Real-time Log Monitoring
```bash
# In a separate terminal, watch server logs
cd server
npm run dev | grep -E "(SECURITY|Blocked|Rate limit)"
```

## 🎯 Expected Test Results Summary

| Test Type | Test Case | Expected Result |
|-----------|-----------|----------------|
| WAF | SQL Injection | `400` - Malicious content detected |
| WAF | XSS Attack | `400` - Malicious content detected |
| WAF | Path Traversal | `400` - Malicious content detected |
| Rate Limiting | 105 general requests | First 100: `200`, Rest: `429` |
| Rate Limiting | 8 auth attempts | First 5: `401`, Rest: `429` |
| Security Headers | All requests | Headers present in response |
| IP Allowlist | Allowed IP | `200` - Access granted |
| IP Allowlist | Blocked IP | `403` - Access denied |
| Request Size | Large payload | `413` - Payload too large |

## 🛠️ Troubleshooting

### Common Issues

1. **Tests not working**: Make sure server is running on `http://localhost:3000`
2. **Rate limits not resetting**: Wait 15 minutes or restart server
3. **Headers missing**: Check that security middleware is properly imported
4. **IP allowlist not working**: Verify `ENABLE_IP_ALLOWLIST=true` in `.env`

### Reset Rate Limits
```bash
# Restart server to reset rate limits
pkill -f "node.*server"
npm run dev
```

### Debug Mode
Add to your `.env`:
```env
NODE_ENV=development
DEBUG=express-rate-limit,express-slow-down
```

## 🎉 Advanced Testing

### Load Testing with Artillery
```bash
npm install -g artillery
echo 'config:
  target: "http://localhost:3000"
  phases:
    - duration: 60
      arrivalRate: 10
scenarios:
  - name: "Load test"
    requests:
      - get:
          url: "/"' > artillery-config.yml

artillery run artillery-config.yml
```

### Security Scanning
```bash
# Install security scanner
npm install -g retire
npm install -g nsp

# Run security audit
npm audit
retire --path server/
```

Happy testing! 🛡️ 