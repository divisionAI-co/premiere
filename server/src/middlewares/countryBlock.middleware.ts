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
  // Skip for development
  if (process.env.NODE_ENV === 'development' && req.headers.bypass_token === 'true') {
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

  // Known IP ranges for blocked countries (partial list)
  const blockedRanges = [
    // Russia (partial ranges)
    /^31\.13\./, /^31\.15\./, /^31\.17\./, /^31\.18\./, /^31\.19\./, /^31\.20\./, /^31\.21\./, /^31\.22\./, /^31\.23\./, /^31\.24\./, /^31\.25\./, /^31\.26\./, /^31\.27\./, /^31\.28\./, /^31\.29\./, /^31\.30\./, /^31\.31\./, /^31\.32\./, /^31\.33\./, /^31\.34\./, /^31\.35\./, /^31\.36\./, /^31\.37\./, /^31\.38\./, /^31\.39\./, /^31\.40\./, /^31\.41\./, /^31\.42\./, /^31\.43\./, /^31\.44\./, /^31\.45\./, /^31\.46\./, /^31\.47\./, /^31\.48\./, /^31\.49\./, /^31\.50\./, /^31\.51\./, /^31\.52\./, /^31\.53\./, /^31\.54\./, /^31\.55\./, /^31\.56\./, /^31\.57\./, /^31\.58\./, /^31\.59\./, /^31\.60\./, /^31\.61\./, /^31\.62\./, /^31\.63\./, /^31\.64\./, /^31\.65\./, /^31\.66\./, /^31\.67\./, /^31\.68\./, /^31\.69\./, /^31\.70\./, /^31\.71\./, /^31\.72\./, /^31\.73\./, /^31\.74\./, /^31\.75\./, /^31\.76\./, /^31\.77\./, /^31\.78\./, /^31\.79\./, /^31\.80\./, /^31\.81\./, /^31\.82\./, /^31\.83\./, /^31\.84\./, /^31\.85\./, /^31\.86\./, /^31\.87\./, /^31\.88\./, /^31\.89\./, /^31\.90\./, /^31\.91\./, /^31\.92\./, /^31\.93\./, /^31\.94\./, /^31\.95\./, /^31\.96\./, /^31\.97\./, /^31\.98\./, /^31\.99\./, /^31\.100\./, /^31\.101\./, /^31\.102\./, /^31\.103\./, /^31\.104\./, /^31\.105\./, /^31\.106\./, /^31\.107\./, /^31\.108\./, /^31\.109\./, /^31\.110\./, /^31\.111\./, /^31\.112\./, /^31\.113\./, /^31\.114\./, /^31\.115\./, /^31\.116\./, /^31\.117\./, /^31\.118\./, /^31\.119\./, /^31\.120\./, /^31\.121\./, /^31\.122\./, /^31\.123\./, /^31\.124\./, /^31\.125\./, /^31\.126\./, /^31\.127\./, /^31\.128\./, /^31\.129\./, /^31\.130\./, /^31\.131\./, /^31\.132\./, /^31\.133\./, /^31\.134\./, /^31\.135\./, /^31\.136\./, /^31\.137\./, /^31\.138\./, /^31\.139\./, /^31\.140\./, /^31\.141\./, /^31\.142\./, /^31\.143\./, /^31\.144\./, /^31\.145\./, /^31\.146\./, /^31\.147\./, /^31\.148\./, /^31\.149\./, /^31\.150\./, /^31\.151\./, /^31\.152\./, /^31\.153\./, /^31\.154\./, /^31\.155\./, /^31\.156\./, /^31\.157\./, /^31\.158\./, /^31\.159\./, /^31\.160\./, /^31\.161\./, /^31\.162\./, /^31\.163\./, /^31\.164\./, /^31\.165\./, /^31\.166\./, /^31\.167\./, /^31\.168\./, /^31\.169\./, /^31\.170\./, /^31\.171\./, /^31\.172\./, /^31\.173\./, /^31\.174\./, /^31\.175\./, /^31\.176\./, /^31\.177\./, /^31\.178\./, /^31\.179\./, /^31\.180\./, /^31\.181\./, /^31\.182\./, /^31\.183\./, /^31\.184\./, /^31\.185\./, /^31\.186\./, /^31\.187\./, /^31\.188\./, /^31\.189\./, /^31\.190\./, /^31\.191\./, /^31\.192\./, /^31\.193\./, /^31\.194\./, /^31\.195\./, /^31\.196\./, /^31\.197\./, /^31\.198\./, /^31\.199\./, /^31\.200\./, /^31\.201\./, /^31\.202\./, /^31\.203\./, /^31\.204\./, /^31\.205\./, /^31\.206\./, /^31\.207\./, /^31\.208\./, /^31\.209\./, /^31\.210\./, /^31\.211\./, /^31\.212\./, /^31\.213\./, /^31\.214\./, /^31\.215\./, /^31\.216\./, /^31\.217\./, /^31\.218\./, /^31\.219\./, /^31\.220\./, /^31\.221\./, /^31\.222\./, /^31\.223\./, /^31\.224\./, /^31\.225\./, /^31\.226\./, /^31\.227\./, /^31\.228\./, /^31\.229\./, /^31\.230\./, /^31\.231\./, /^31\.232\./, /^31\.233\./, /^31\.234\./, /^31\.235\./, /^31\.236\./, /^31\.237\./, /^31\.238\./, /^31\.239\./, /^31\.240\./, /^31\.241\./, /^31\.242\./, /^31\.243\./, /^31\.244\./, /^31\.245\./, /^31\.246\./, /^31\.247\./, /^31\.248\./, /^31\.249\./, /^31\.250\./, /^31\.251\./, /^31\.252\./, /^31\.253\./, /^31\.254\./, /^31\.255\./,
    // Add more ranges for other countries as needed
  ];

  // Check if IP matches any blocked range
  for (const range of blockedRanges) {
    if (range.test(clientIP)) {
      console.log(`Blocked request from blocked IP range: ${clientIP}`);
      return res.status(403).json({ 
        error: 'Access denied - Your location is not permitted to access this service',
        code: 'COUNTRY_BLOCKED'
      });
    }
  }

  next();
};
