# Country Blocking Feature

## Overview

This feature blocks access to your application from specific countries: **Russia, Mongolia, Syria, Vietnam, and Pakistan**. It works alongside your existing IP whitelisting system to provide additional security.

## How It Works

### 1. **GeoIP Detection**
- Uses the free `ip-api.com` service to detect the country from IP addresses
- Caches results for 24 hours to reduce API calls
- Handles up to 1000 requests per day (free tier limit)

### 2. **IP Range Fallback**
- Includes known IP ranges for blocked countries as a fallback
- Works even if the GeoIP service is unavailable
- More comprehensive coverage for blocked regions

### 3. **Smart Bypass**
- Automatically bypasses localhost and private IP ranges
- Development mode bypass with `bypass_token` header
- Configurable fail-open behavior

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Enable/disable country blocking (default: true)
ENABLE_COUNTRY_BLOCK=true

# Development bypass (default: true in development)
NODE_ENV=development
```

### Configuration File

Edit `src/config/countryBlock.config.ts` to modify:

- **Blocked countries**: Add/remove country codes
- **GeoIP service**: Change service URL or timeout
- **Cache settings**: Adjust TTL and cache size
- **IP ranges**: Add more specific IP ranges

## Usage

### Automatic Blocking

The middleware automatically blocks requests from:
- 🇷🇺 Russia (RU)
- 🇲🇳 Mongolia (MN)  
- 🇸🇾 Syria (SY)
- 🇻🇳 Vietnam (VN)
- 🇵🇰 Pakistan (PK)

### Development Bypass

For development/testing, add this header to your requests:

```bash
curl -H "bypass_token: true" http://localhost:3000/api/endpoint
```

### Error Response

Blocked requests receive:

```json
{
  "error": "Access denied - Your location is not permitted to access this service",
  "code": "COUNTRY_BLOCKED"
}
```

## Testing

Run the test suite to verify blocking behavior:

```bash
node test_country_block.js
```

This will test:
- ✅ Allowed countries (US, localhost)
- 🚫 Blocked countries (RU, VN, PK, SY, MN)
- 🔓 Bypass token functionality

## Monitoring

### Logs

The system logs:
- Blocked requests with country and IP
- GeoIP service errors
- Cache hits/misses

### Metrics to Monitor

```bash
# Count blocked requests
grep "Blocked request from blocked country" /var/log/your-app.log | wc -l

# Check for GeoIP errors
grep "Country block error" /var/log/your-app.log

# Monitor cache performance
grep "IP country cache" /var/log/your-app.log
```

## Security Considerations

### 1. **VPN Detection**
- Users can bypass with VPNs
- Consider additional security measures
- Monitor for unusual traffic patterns

### 2. **Rate Limiting**
- GeoIP service has rate limits
- Cache reduces API calls
- Fallback to IP ranges

### 3. **False Positives**
- Some legitimate users may be blocked
- Monitor logs for complaints
- Adjust IP ranges if needed

## Troubleshooting

### Common Issues

1. **All requests blocked**
   - Check `ENABLE_COUNTRY_BLOCK` setting
   - Verify GeoIP service is accessible
   - Check network connectivity

2. **No blocking happening**
   - Verify middleware is loaded in `server.ts`
   - Check if bypass token is being used
   - Review logs for errors

3. **Performance issues**
   - Reduce cache TTL
   - Increase timeout values
   - Consider using paid GeoIP service

### Debug Mode

Enable detailed logging:

```typescript
// In countryBlock.config.ts
LOG_BLOCKED_REQUESTS: true,
LOG_ERRORS: true
```

## Production Deployment

### 1. **Environment Setup**
```env
NODE_ENV=production
ENABLE_COUNTRY_BLOCK=true
```

### 2. **Monitoring**
- Set up alerts for blocked requests
- Monitor GeoIP service availability
- Track cache hit rates

### 3. **Backup Plan**
- IP range fallback ensures blocking works
- Consider paid GeoIP service for reliability
- Monitor for new IP ranges from blocked countries

## API Reference

### Middleware Functions

```typescript
// Main country blocking middleware
import { countryBlock } from './middlewares/countryBlock.middleware';

// Simple IP range blocking (fallback)
import { simpleCountryBlock } from './middlewares/countryBlock.middleware';
```

### Configuration

```typescript
import { COUNTRY_BLOCK_CONFIG, BLOCKED_IP_RANGES } from './config/countryBlock.config';
```

## Updates

### Adding New Countries

1. Add country code to `BLOCKED_COUNTRIES` array
2. Add IP ranges to `BLOCKED_IP_RANGES` object
3. Test with `test_country_block.js`
4. Deploy and monitor

### Removing Countries

1. Remove from `BLOCKED_COUNTRIES` array
2. Remove IP ranges from `BLOCKED_IP_RANGES`
3. Clear cache if needed
4. Deploy and monitor

## Support

For issues or questions:
1. Check the logs for error messages
2. Run the test suite
3. Verify configuration settings
4. Review this documentation
