# Production Security Configuration

## 🚀 Production Environment Variables

### **Critical Security Settings**
```env
# Environment
NODE_ENV=production

# Security Features
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=203.0.113.50,198.51.100.0/24,192.168.1.100

# CORS Configuration
FRONTEND_URL=https://your-app.example.com

# Rate Limiting (Stricter for Production)
RATE_LIMIT_WINDOW_MS=900000         # 15 minutes
RATE_LIMIT_MAX_REQUESTS=50          # Reduced from 100 to 50
AUTH_RATE_LIMIT_MAX=3               # Reduced from 5 to 3

# Database (Use connection pooling in production)
DATABASE_URL=postgresql://username:password@prod-db-host:5432/premiere_prod

# JWT (Use strong secret)
JWT_SECRET=your-super-secure-256-bit-random-jwt-secret-key-here

# Email Configuration
EMAIL=noreply@your-company.com
EMAIL_PASSWORD=your-app-specific-password
```

## 🛡️ Recommended Production Values

### **IP Allowlisting Configuration**

#### Option 1: Office + Cloud Infrastructure
```env
ENABLE_IP_ALLOWLIST=true
# Office IP, AWS/Azure subnet, specific server IPs
ALLOWED_IPS=203.0.113.50,10.0.0.0/8,172.16.0.0/12,192.168.1.0/24
```

#### Option 2: Specific Known IPs Only
```env
ENABLE_IP_ALLOWLIST=true
# Only specific trusted IPs
ALLOWED_IPS=203.0.113.50,198.51.100.25,192.168.1.100
```

#### Option 3: Disable for Public Access
```env
ENABLE_IP_ALLOWLIST=false
# Rely on other security measures (WAF, rate limiting, auth)
```

### **Rate Limiting (Production Recommended)**

#### High Security Environment
```env
RATE_LIMIT_MAX_REQUESTS=30          # Very strict
AUTH_RATE_LIMIT_MAX=2               # Only 2 auth attempts
```

#### Balanced Security/Usability
```env
RATE_LIMIT_MAX_REQUESTS=50          # Moderate
AUTH_RATE_LIMIT_MAX=3               # 3 auth attempts
```

#### High Traffic Environment
```env
RATE_LIMIT_MAX_REQUESTS=100         # More permissive
AUTH_RATE_LIMIT_MAX=5               # 5 auth attempts
```

## 🔧 Trust Proxy Configuration

### **Reverse Proxy Setup**

#### Behind Nginx/Apache
```javascript
// In server.ts - already configured
app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal'])
```

#### Behind Specific Load Balancer
```javascript
// If you know your load balancer IPs
app.set('trust proxy', ['127.0.0.1', '10.0.0.0/8', 'your-lb-ip'])
```

#### Behind AWS ALB/CloudFlare
```javascript
// For cloud providers (use with caution)
app.set('trust proxy', 1) // Trust first proxy only
```

## 🌐 CORS Production Settings

### **Single Domain**
```env
FRONTEND_URL=https://your-app.example.com
```

### **Multiple Domains** (modify in code)
```javascript
// In security.middleware.ts, update corsConfig:
const allowedOrigins = [
  'https://your-app.example.com',
  'https://admin.your-app.example.com',
  'https://api.your-app.example.com'
];
```

## 📊 Production Security Hardening

### **Additional Environment Variables**
```env
# Disable development features
DEBUG=false
BYPASS_RATE_LIMIT=false

# SSL/TLS Settings
FORCE_HTTPS=true
SECURE_COOKIES=true

# Session Security
SESSION_SECRET=another-super-secure-256-bit-session-secret

# Logging
LOG_LEVEL=warn
SECURITY_LOG_LEVEL=info
```

## 🔐 Security Headers Production Tuning

### **Content Security Policy (Strict)**
Modify in `security.middleware.ts`:
```javascript
contentSecurityPolicy: {
  directives: {
    defaultSrc: ["'self'"],
    styleSrc: ["'self'"],                    // Remove 'unsafe-inline'
    scriptSrc: ["'self'"],                   // No external scripts
    imgSrc: ["'self'", "https:"],           // Only HTTPS images
    connectSrc: ["'self'"],                  // API calls only to self
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],             // Prevent embedding
    upgradeInsecureRequests: []
  }
}
```

## 🚨 Critical Production Checklist

### **Before Deployment:**
- [ ] Change all default passwords/secrets
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `ALLOWED_IPS` for your infrastructure
- [ ] Set restrictive rate limits
- [ ] Update `FRONTEND_URL` to production domain
- [ ] Use strong JWT secrets (256-bit minimum)
- [ ] Enable HTTPS enforcement
- [ ] Configure proper database connection strings
- [ ] Set up monitoring/logging
- [ ] Test all security features in staging environment

### **After Deployment:**
- [ ] Monitor security logs for blocked requests
- [ ] Verify rate limiting is working
- [ ] Test IP allowlisting (if enabled)
- [ ] Confirm all security headers are present
- [ ] Run security scans/penetration tests
- [ ] Set up alerts for security events

## 📈 Monitoring & Alerting

### **Key Metrics to Monitor:**
```bash
# Rate limit violations
grep "429" /var/log/your-app.log | wc -l

# Blocked malicious requests  
grep "Malicious content detected" /var/log/your-app.log

# IP allowlist blocks
grep "Access denied" /var/log/your-app.log

# Authentication failures
grep "Authentication failed" /var/log/your-app.log
```

### **Alert Thresholds:**
- **Rate limit violations**: > 100/hour
- **Malicious requests**: > 10/hour  
- **IP blocks**: > 50/hour
- **Auth failures**: > 500/hour

## 🔄 Regular Security Maintenance

### **Weekly:**
- Review security logs
- Check for unusual traffic patterns
- Verify rate limits are appropriate

### **Monthly:**
- Update security dependencies
- Review and update IP allowlists
- Audit user accounts and permissions

### **Quarterly:**
- Security penetration testing
- Review and update security policies
- Update secrets/certificates

## 🆘 Emergency Procedures

### **Under Attack:**
```env
# Temporarily increase security
RATE_LIMIT_MAX_REQUESTS=10
AUTH_RATE_LIMIT_MAX=1
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=your-trusted-admin-ip-only
```

### **Rollback Security:**
```bash
# Keep previous .env as backup
cp .env .env.backup
# Quick restore if needed
cp .env.backup .env && systemctl restart your-app
```

## 🎯 Example Production .env

```env
# === PRODUCTION CONFIGURATION ===
NODE_ENV=production

# Security
ENABLE_IP_ALLOWLIST=true
ALLOWED_IPS=203.0.113.50,198.51.100.0/24
RATE_LIMIT_MAX_REQUESTS=50
AUTH_RATE_LIMIT_MAX=3

# Application
FRONTEND_URL=https://premiere.your-company.com
DATABASE_URL=postgresql://premiere_user:secure_password@prod-db.your-company.com:5432/premiere_prod

# Secrets (Generate new ones!)
JWT_SECRET=9f8d7c6b5a4e3d2c1b0a9f8e7d6c5b4a3e2d1c0b9a8f7e6d5c4b3a2e1d0c9b8a
SESSION_SECRET=8e7d6c5b4a3e2d1c0b9a8f7e6d5c4b3a2e1d0c9b8a7f6e5d4c3b2a1e0d9c8b7

# Email
EMAIL=noreply@your-company.com
EMAIL_PASSWORD=your-gmail-app-password

# Monitoring
LOG_LEVEL=warn
SECURITY_LOG_LEVEL=info
```

Remember: **Never commit production secrets to version control!** Use proper secret management services in production. 