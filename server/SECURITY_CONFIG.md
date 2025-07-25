# Security Configuration Guide

## Environment Variables

Add these security-related environment variables to your `.env` file:

```env
# IP Allowlisting (comma-separated list of allowed IPs)
ENABLE_IP_ALLOWLIST=false
ALLOWED_IPS=127.0.0.1,::1,192.168.1.0/24

# Rate Limiting Configuration
RATE_LIMIT_WINDOW_MS=900000         # 15 minutes in milliseconds
RATE_LIMIT_MAX_REQUESTS=100         # Max requests per window
AUTH_RATE_LIMIT_MAX=5               # Max auth attempts per window

# CORS Configuration
FRONTEND_URL=http://localhost:3000  # Your frontend URL

# Environment
NODE_ENV=production                 # Set to production for enhanced security
```

## Security Features Implemented

### 1. Web Application Firewall (WAF)
- **Security Headers**: HSTS, CSP, X-Frame-Options, etc.
- **Input Validation**: SQL injection, XSS, and path traversal protection
- **Request Size Limiting**: Prevents large payload attacks
- **Content Security Policy**: Restricts resource loading

### 2. IP Allowlisting
- **Environment Control**: Enable/disable via `ENABLE_IP_ALLOWLIST`
- **Flexible Configuration**: Support for individual IPs and CIDR notation
- **Logging**: Blocked requests are logged for monitoring

### 3. DDoS Protection
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Speed Limiting**: Introduces delays for excessive requests
- **Auth Protection**: Stricter limits on authentication endpoints (5 attempts per 15 minutes)
- **Progressive Delays**: Increasingly longer delays for repeated offenders

## Security Layers Applied

1. **Security Logging**: All security events logged
2. **IP Allowlisting**: Early blocking of unauthorized IPs
3. **Request Size Limits**: Prevent large payload attacks
4. **Security Headers**: Browser-level protection
5. **CORS**: Cross-origin request protection
6. **Speed Limiting**: Traffic shaping
7. **Rate Limiting**: Request frequency control
8. **Input Sanitization**: Malicious content detection

## Trust Proxy Configuration

The application uses a secure trust proxy configuration:
```javascript
app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal'])
```

This setting:
- ✅ **Allows local development** (127.0.0.1, ::1)
- ✅ **Supports Docker/containers** (linklocal addresses)
- ✅ **Works with reverse proxies** (private networks)
- ❌ **Prevents IP spoofing** from external sources

For production behind specific proxies, you may need to adjust this setting.

## Configuration Examples

### Production Environment
```env
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=203.0.113.0/24,198.51.100.50
NODE_ENV=production
```

### Development Environment
```env
ENABLE_IP_ALLOWLIST=false
ALLOWED_IPS=127.0.0.1,::1
NODE_ENV=development
```

### High-Security Environment
```env
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=specific.office.ip.address
RATE_LIMIT_MAX_REQUESTS=50
AUTH_RATE_LIMIT_MAX=3
```

## Monitoring and Logs

Security events are logged with the format:
```
[SECURITY] 2024-01-01T12:00:00.000Z - IP: 192.168.1.100 - POST /api/authenticate - UA: Mozilla/5.0...
```

Monitor these logs for:
- Blocked IP addresses
- Rate limit violations
- Malicious content detection
- Authentication failures

## Testing the Security Features

### Test Rate Limiting
```bash
# Test general rate limiting
for i in {1..105}; do curl http://localhost:3000/api/users; done

# Test auth rate limiting
for i in {1..7}; do curl -X POST http://localhost:3000/api/authenticate -d '{"username":"test","password":"test"}' -H "Content-Type: application/json"; done
```

### Test IP Allowlisting
1. Enable IP allowlisting: `ENABLE_IP_ALLOWLIST=true`
2. Set allowed IPs to exclude your current IP
3. Try accessing the API - should be blocked

### Test WAF
```bash
# Test SQL injection detection
curl -X POST http://localhost:3000/api/users -d '{"username":"admin","password":"password OR 1=1"}' -H "Content-Type: application/json"

# Test XSS detection
curl -X POST http://localhost:3000/api/users -d '{"username":"<script>alert(1)</script>"}' -H "Content-Type: application/json"
```

## Performance Impact

- **Rate Limiting**: Minimal overhead, uses in-memory store
- **WAF Input Validation**: Low impact, regex-based filtering
- **IP Allowlisting**: Negligible overhead when disabled
- **Security Headers**: No performance impact

## Customization

You can modify security settings in `src/middlewares/security.middleware.ts`:
- Adjust rate limits
- Add custom IP ranges
- Modify WAF patterns
- Configure security headers 