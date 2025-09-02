import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { COUNTRY_BLOCK_CONFIG, BLOCKED_IP_RANGES } from '../config/countryBlock.config';

// Countries to block
const BLOCKED_COUNTRIES = COUNTRY_BLOCK_CONFIG.BLOCKED_COUNTRIES;

// Cache for IP to country mapping (to avoid repeated API calls)
const ipCountryCache = new Map<string, string>();
const CACHE_TTL = COUNTRY_BLOCK_CONFIG.CACHE.TTL; // 24 hours in milliseconds

interface CacheEntry {
  country: string;
  timestamp: number;
}

// Get country from IP using free GeoIP service
async function getCountryFromIP(ip: string): Promise<string | null> {
  try {
    // Check cache first
    const cached = ipCountryCache.get(ip);
    if (cached) {
      const entry = cached as unknown as CacheEntry;
      if (Date.now() - entry.timestamp < CACHE_TTL) {
        return entry.country;
      }
      // Cache expired, remove it
      ipCountryCache.delete(ip);
    }

    // Use ipapi.co (free tier: 1000 requests/day)
    const response = await axios.get(`${COUNTRY_BLOCK_CONFIG.GEOIP_SERVICE.URL}/${ip}?fields=${COUNTRY_BLOCK_CONFIG.GEOIP_SERVICE.FIELDS}`, {
      timeout: COUNTRY_BLOCK_CONFIG.GEOIP_SERVICE.TIMEOUT // 5 second timeout
    });

    if (response.data && response.data.countryCode) {
      const country = response.data.countryCode;
      
      // Cache the result
      ipCountryCache.set(ip, JSON.stringify({
        country,
        timestamp: Date.now()
      }));

      return country;
    }

    return null;
  } catch (error) {
    console.error(`Error getting country for IP ${ip}:`, error);
    return null;
  }
}

// Country blocking middleware
export const countryBlock = async (req: Request, res: Response, next: NextFunction) => {
  // Skip country blocking if disabled or in development
  if (!COUNTRY_BLOCK_CONFIG.ENABLED || 
      (COUNTRY_BLOCK_CONFIG.DEVELOPMENT_BYPASS && req.headers.bypass_token === 'true')) {
    return next();
  }

  const clientIP = req.ip || 
                   req.connection.remoteAddress || 
                   req.socket.remoteAddress ||
                   (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim();

  if (!clientIP) {
    console.log('Country block: Unable to determine client IP');
    return res.status(403).json({ error: 'Access denied - Unable to determine location' });
  }

  // Skip localhost and private IPs
  if (clientIP === '::1' || clientIP === '127.0.0.1' || 
      clientIP.startsWith('192.168.') || 
      clientIP.startsWith('10.') || 
      clientIP.startsWith('172.')) {
    return next();
  }

  try {
    const country = await getCountryFromIP(clientIP);
    
    if (country && BLOCKED_COUNTRIES.includes(country)) {
      if (COUNTRY_BLOCK_CONFIG.LOG_BLOCKED_REQUESTS) {
        console.log(`Blocked request from blocked country: ${country} (IP: ${clientIP})`);
      }
      return res.status(403).json({ 
        error: 'Access denied - Your location is not permitted to access this service',
        code: 'COUNTRY_BLOCKED'
      });
    }

    next();
  } catch (error) {
    if (COUNTRY_BLOCK_CONFIG.LOG_ERRORS) {
      console.error('Country block error:', error);
    }
    // If we can't determine country, allow the request (fail open)
    if (COUNTRY_BLOCK_CONFIG.FAIL_OPEN) {
      next();
    } else {
      return res.status(403).json({ error: 'Access denied - Unable to verify location' });
    }
  }
};

// Alternative: Simple IP range blocking for known ranges
export const simpleCountryBlock = (req: Request, res: Response, next: NextFunction) => {
  // Skip country blocking if disabled or in development with bypass token
  if (!COUNTRY_BLOCK_CONFIG.ENABLED || 
      (COUNTRY_BLOCK_CONFIG.DEVELOPMENT_BYPASS && req.headers.bypass_token === 'true')) {
    return next();
  }

  const clientIP = req.ip || 
                   req.connection.remoteAddress || 
                   req.socket.remoteAddress ||
                   (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim();

  if (!clientIP) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Skip localhost and private IPs
  if (clientIP === '::1' || clientIP === '127.0.0.1' || 
      clientIP.startsWith('192.168.') || 
      clientIP.startsWith('10.') || 
      clientIP.startsWith('172.')) {
    return next();
  }

  // Known IP ranges for blocked countries
  const blockedRanges = [
    // Russia (major ranges)
    /^31\.13\./, /^31\.15\./, /^31\.17\./, /^31\.18\./, /^31\.19\./, /^31\.20\./, 
    /^46\.17\./, /^46\.21\./, /^46\.29\./, /^46\.36\./, /^46\.39\./, /^46\.41\./,
    /^77\.88\./, /^78\.108\./, /^78\.109\./, /^78\.110\./, /^78\.111\./,
    /^85\.21\./, /^85\.26\./, /^85\.113\./, /^85\.114\./, /^85\.115\./,
    /^91\.103\./, /^91\.105\./, /^91\.106\./, /^91\.107\./, /^91\.108\./,
    /^176\.9\./, /^176\.59\./, /^176\.99\./, /^176\.101\./, /^176\.110\./,
    /^188\.113\./, /^188\.114\./, /^188\.120\./, /^188\.134\./, /^188\.162\./,
    
    // Vietnam (major ranges)
    /^103\.1\./, /^103\.2\./, /^103\.3\./, /^103\.4\./, /^103\.5\./,
    /^113\.160\./, /^113\.161\./, /^113\.162\./, /^113\.163\./, /^113\.164\./,
    /^115\.73\./, /^115\.74\./, /^115\.75\./, /^115\.76\./, /^115\.77\./,
    /^117\.1\./, /^117\.2\./, /^117\.3\./, /^117\.4\./, /^117\.5\./,
    /^118\.69\./, /^118\.70\./, /^118\.71\./, /^118\.72\./, /^118\.73\./,
    /^171\.224\./, /^171\.225\./, /^171\.226\./, /^171\.227\./, /^171\.228\./,
    
    // Pakistan (major ranges)
    /^103\.11\./, /^103\.12\./, /^103\.31\./, /^103\.47\./, /^103\.53\./,
    /^110\.36\./, /^110\.37\./, /^110\.38\./, /^110\.39\./, /^110\.40\./,
    /^111\.68\./, /^111\.69\./, /^111\.88\./, /^111\.89\./, /^111\.90\./,
    /^116\.58\./, /^116\.71\./, /^116\.90\./, /^116\.206\./, /^116\.214\./,
    /^119\.73\./, /^119\.152\./, /^119\.153\./, /^119\.154\./, /^119\.155\./,
    
    // Syria (major ranges)
    /^5\.0\./, /^5\.1\./, /^5\.2\./, /^5\.3\./, /^5\.4\./,
    /^37\.98\./, /^37\.99\./, /^37\.238\./, /^37\.239\./, /^37\.240\./,
    /^46\.19\./, /^46\.20\./, /^46\.161\./, /^46\.162\./, /^46\.163\./,
    /^62\.201\./, /^62\.240\./, /^62\.241\./, /^62\.242\./, /^62\.243\./,
    /^77\.44\./, /^77\.45\./, /^77\.46\./, /^77\.47\./, /^77\.48\./,
    
    // Mongolia (major ranges)
    /^103\.48\./, /^103\.49\./, /^103\.50\./, /^103\.51\./, /^103\.52\./,
    /^202\.131\./, /^202\.170\./, /^202\.179\./, /^202\.180\./, /^202\.181\./,
    /^203\.34\./, /^203\.169\./, /^203\.174\./, /^203\.175\./, /^203\.176\./,
    /^210\.186\./, /^210\.187\./, /^210\.188\./, /^210\.189\./, /^210\.190\./,
    /^218\.100\./, /^218\.187\./, /^218\.251\./, /^218\.252\./, /^218\.253\./
  ];

  // Check if IP matches any blocked range
  for (const range of blockedRanges) {
    if (range.test(clientIP)) {
      if (COUNTRY_BLOCK_CONFIG.LOG_BLOCKED_REQUESTS) {
        console.log(`🚫 Blocked request from blocked IP range: ${clientIP} (matched: ${range.source})`);
      }
      return res.status(403).json({ 
        error: 'Access denied - Your location is not permitted to access this service',
        code: 'COUNTRY_BLOCKED'
      });
    }
  }

  // Log allowed requests in development
  if (COUNTRY_BLOCK_CONFIG.DEVELOPMENT_BYPASS) {
    console.log(`✅ Allowed request from IP: ${clientIP} (no blocked range matched)`);
  }

  next();
};
