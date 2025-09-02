# DDoS Protection Implementation

## Overview

This server implements comprehensive DDoS (Distributed Denial of Service) protection through multiple layers of security middleware. The protection mechanisms are designed to prevent various types of attacks while maintaining service availability for legitimate users.

## Protection Layers

### 1. **Rate Limiting** 🚦
- **General Rate Limit**: 100 requests per IP per 15 minutes
- **Authentication Rate Limit**: 5 login attempts per IP per 15 minutes
- **Purpose**: Prevents brute force attacks and excessive API usage

```typescript
// General rate limiting
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  }
});

// Stricter authentication rate limiting
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per 15 minutes
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  }
});
```

### 2. **Speed Limiting** ⏳
- **Threshold**: Requests start getting delayed after 50 requests per 15 minutes
- **Delay**: Progressive delay up to 20 seconds maximum
- **Purpose**: Slows down suspicious traffic without completely blocking it

```typescript
export const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Allow 50 requests per windowMs without delay
  delayMs: () => 500, // Fixed delay function
  maxDelayMs: 20000, // Maximum delay of 20 seconds
});
```

### 3. **Request Size Limiting** 📏
- **Maximum Size**: 50MB per request
- **Purpose**: Prevents large payload attacks that could consume server resources

```typescript
export const requestSizeLimit = (req, res, next) => {
  const maxSize = 50 * 1024 * 1024; // 50MB max request size
  
  if (req.headers['content-length']) {
    const contentLength = parseInt(req.headers['content-length']);
    if (contentLength > maxSize) {
      return res.status(413).json({ error: 'Request too large' });
    }
  }
  
  next();
};
```

### 4. **WAF (Web Application Firewall)** 🛡️
- **SQL Injection Protection**: Detects and blocks SQL injection attempts
- **XSS Protection**: Prevents cross-site scripting attacks
- **Path Traversal Protection**: Blocks directory traversal attempts
- **Purpose**: Filters malicious input before it reaches the application logic

```typescript
const sqlInjectionPatterns = [
  /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute)\s+(all\s+)?(distinct\s+)?[\w\*])/gi,
  /(\'|\").*(\b(union|select|insert|update|delete|drop|create|alter)\b)/gi,
  // ... more patterns
];

const xssPatterns = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi
];
```

### 5. **IP Allowlisting** (Optional) 📋
- **Configuration**: Can be enabled via `ENABLE_IP_ALLOWLIST=true`
- **Purpose**: Only allows requests from pre-approved IP addresses
- **Use Case**: High-security environments or maintenance mode

### 6. **Security Headers** 🔒
- **HSTS**: Enforces HTTPS connections
- **CSP**: Content Security Policy to prevent XSS
- **X-Frame-Options**: Prevents clickjacking
- **Purpose**: Provides browser-level security enhancements

## Testing DDoS Protection

### Quick Test
```bash
node quick_ddos_test.js
```

### Comprehensive Test Suite
```bash
node ddos_test.js
```

### Manual Testing with cURL

#### Test Rate Limiting
```bash
# Send multiple requests rapidly
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/authenticate \
    -H "Content-Type: application/json" \
    -H "X-Forwarded-For: 192.168.1.100" \
    -d '{"username":"test","password":"test"}' &
done
```

#### Test WAF Protection
```bash
# Test SQL Injection
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -d '{"username":"admin'\'''; DROP TABLE users; --","password":"test"}'

# Test XSS
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -d '{"username":"<script>alert(\"xss\")</script>","password":"test"}'
```

## Expected Responses

### Rate Limiting Response
```json
{
  "error": "Too many requests from this IP, please try again later.",
  "retryAfter": "15 minutes"
}
```
**Status Code**: 429 (Too Many Requests)

### WAF Block Response
```json
{
  "error": "Malicious content detected"
}
```
**Status Code**: 400 (Bad Request)

### Request Too Large Response
```json
{
  "error": "Request too large"
}
```
**Status Code**: 413 (Payload Too Large)

## Configuration

### Environment Variables
```env
# Enable/disable IP allowlisting
ENABLE_IP_ALLOWLIST=false
ALLOWED_IPS=127.0.0.1,::1,192.168.1.0/24

# Development bypass (allows bypass_token header)
NODE_ENV=development
```

### Middleware Order (Important!)
The middleware is applied in this specific order for optimal security:

1. **Security Logger** - Logs security-relevant requests
2. **Country Block** - Blocks requests from specific countries
3. **IP Allowlist** - Blocks unauthorized IPs (if enabled)
4. **Request Size Limit** - Limits request payload size
5. **Security Headers** - Applies security headers
6. **CORS** - Cross-origin resource sharing configuration
7. **Speed Limiter** - Slows down suspicious traffic
8. **Rate Limiter** - General rate limiting
9. **JSON Parser** - Parses JSON with size limit
10. **WAF Input Sanitization** - Filters malicious input

## Monitoring and Alerting

### Log Messages to Monitor
```bash
# Rate limiting
grep "Too many requests" /var/log/your-app.log

# WAF blocks
grep "Blocked malicious request" /var/log/your-app.log

# Country blocking
grep "Blocked request from blocked country" /var/log/your-app.log

# Large requests
grep "Request too large" /var/log/your-app.log
```

### Metrics to Track
- Requests per minute by IP
- Rate limiting trigger frequency
- WAF block frequency
- Average response time
- Error rate (4xx/5xx responses)

## Production Recommendations

### 1. **Adjust Rate Limits**
- Monitor legitimate user patterns
- Adjust limits based on actual usage
- Consider different limits for different endpoints

### 2. **Enable Logging**
- Set up centralized logging
- Monitor security events in real-time
- Set up alerts for unusual patterns

### 3. **Regular Updates**
- Keep WAF patterns updated
- Monitor for new attack vectors
- Update IP ranges for country blocking

### 4. **Load Balancer Integration**
- Use load balancer rate limiting as first line of defense
- Configure proper proxy headers
- Enable DDoS protection at infrastructure level

### 5. **Monitoring Dashboard**
- Set up real-time monitoring
- Track security metrics
- Alert on threshold breaches

## Troubleshooting

### Common Issues

1. **Legitimate Users Getting Blocked**
   - Check rate limit configuration
   - Verify IP detection is working correctly
   - Consider whitelisting specific IPs

2. **Rate Limiting Not Working**
   - Verify proxy configuration (`trust proxy` setting)
   - Check if `X-Forwarded-For` headers are being set correctly
   - Ensure middleware order is correct

3. **WAF False Positives**
   - Review WAF patterns
   - Add exceptions for legitimate use cases
   - Monitor and adjust patterns based on false positives

4. **Performance Impact**
   - Monitor response times
   - Consider caching for rate limit checks
   - Optimize middleware order

## Security Best Practices

1. **Defense in Depth**: Use multiple protection layers
2. **Regular Testing**: Run DDoS tests regularly
3. **Monitor Logs**: Set up real-time monitoring
4. **Update Regularly**: Keep protection mechanisms updated
5. **Incident Response**: Have a plan for handling attacks
6. **Backup Systems**: Ensure fallback mechanisms are in place

## Attack Scenarios Covered

✅ **Volumetric Attacks**: Rate limiting and speed limiting  
✅ **Application Layer Attacks**: WAF protection  
✅ **Brute Force Attacks**: Authentication rate limiting  
✅ **Resource Exhaustion**: Request size limiting  
✅ **Geographic Attacks**: Country-based blocking  
✅ **Distributed Attacks**: IP-based rate limiting  

## Conclusion

This comprehensive DDoS protection implementation provides multiple layers of security to protect against various types of attacks. Regular testing and monitoring are essential to ensure the protection mechanisms are working effectively and not impacting legitimate users.
