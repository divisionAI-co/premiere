import helmet from 'helmet';
import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';
import slowDown from 'express-slow-down';
import { Request, Response, NextFunction } from 'express';
import cors from 'cors';

// IP Allowlist configuration
const ALLOWED_IPS = process.env.ALLOWED_IPS?.split(',') || [];
const IP_ALLOWLIST_ENABLED = process.env.ENABLE_IP_ALLOWLIST === 'true';

// WAF - Security Headers Middleware
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'same-origin' }
});

// CORS Configuration
export const corsConfig = cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5147'
    ].filter(Boolean);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'bypass_token']
});

// DDoS Protection - Rate Limiting
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Increased from 100 to 500 requests per 15 minutes for better UX
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Trust proxy is configured at app level in server.ts
  validate: {
    trustProxy: false // Disable trust proxy validation warning
  }
});

// Stricter rate limiting for authentication endpoints
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25, // Increased from 5 to 25 attempts per 15 minutes for better UX while maintaining security
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers.bypass_token === 'true', // Skip rate limiting for development
  validate: {
    trustProxy: false // Disable trust proxy validation warning
  }
});

// Speed limiter - slows down requests when threshold is reached
export const speedLimiter: any = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 200, // Increased from 50 to 200 requests before slowdown for better UX
  delayMs: () => 500, // Fixed function format for v2 compatibility
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  validate: {
    delayMs: false // Disable the warning message
  }
});

// IP Allowlisting Middleware
export const ipAllowlist = (req: Request, res: Response, next: NextFunction) => {
  if (!IP_ALLOWLIST_ENABLED) {
    return next();
  }

  const clientIP = req.ip || 
                   req.connection.remoteAddress || 
                   req.socket.remoteAddress ||
                   (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim();

  if (!clientIP) {
    return res.status(403).json({ error: 'Unable to determine client IP' });
  }

  // Check if IP is in allowlist
  const isAllowed = ALLOWED_IPS.some(allowedIP => {
    if (allowedIP.includes('/')) {
      // CIDR notation support (basic)
      return clientIP.startsWith(allowedIP.split('/')[0]);
    }
    return clientIP === allowedIP;
  });

  if (!isAllowed) {
    console.log(`Blocked request from IP: ${clientIP}`);
    return res.status(403).json({ 
      error: 'Access denied. Your IP address is not allowed.' 
    });
  }

  next();
};

// WAF - Input Validation and Sanitization
export const inputSanitization = (req: Request, res: Response, next: NextFunction) => {
  // SQL Injection patterns (more precise to avoid false positives)
  const sqlInjectionPatterns = [
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute)\s+(all\s+)?(distinct\s+)?[\w\*])/gi,
    /(\'|\").*(\b(union|select|insert|update|delete|drop|create|alter)\b)/gi,
    /(\bor\b|\band\b)\s*[\w\'"]*\s*(\=|\<|\>)/gi,
    /(--\s|\/\*|\*\/)/g,
    /(\'\s*(or|and)\s*\'\s*=\s*\')/gi,
    /(\'\s*(or|and)\s*1\s*=\s*1)/gi
  ];

  // XSS patterns
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi
  ];

  // Directory traversal patterns
  const pathTraversalPatterns = [
    /\.\.\//g,
    /\.\.\\/g,
    /%2e%2e%2f/gi,
    /%2e%2e%5c/gi
  ];

  const checkPayload = (payload: any, key?: string, isPassword?: boolean): boolean => {
    if (typeof payload === 'string') {
      // Skip password validation for certain fields
      if (isPassword || key === 'password') {
        // Only check for obvious script injection in passwords, not SQL patterns
        if (xssPatterns.some(pattern => pattern.test(payload))) {
          return false;
        }
        return true; // Allow complex passwords with special characters
      }
      
      // Check for SQL injection (but skip for legitimate fields)
      if (sqlInjectionPatterns.some(pattern => pattern.test(payload))) {
        return false;
      }
      
      // Check for XSS
      if (xssPatterns.some(pattern => pattern.test(payload))) {
        return false;
      }
      
      // Check for path traversal
      if (pathTraversalPatterns.some(pattern => pattern.test(payload))) {
        return false;
      }
    }
    
    if (typeof payload === 'object' && payload !== null) {
      for (const key in payload) {
        const isPasswordField = key === 'password' || key === 'newPassword' || key === 'currentPassword';
        if (!checkPayload(payload[key], key, isPasswordField)) {
          return false;
        }
      }
    }
    
    return true;
  };

  // Check request body
  if (req.body && !checkPayload(req.body)) {
    console.log(`Blocked malicious request from IP: ${req.ip}`, {
      url: req.url,
      body: req.body,
      userAgent: req.headers['user-agent']
    });
    return res.status(400).json({ error: 'Malicious content detected' });
  }

  // Check query parameters
  if (req.query && !checkPayload(req.query)) {
    console.log(`Blocked malicious query from IP: ${req.ip}`, {
      url: req.url,
      query: req.query
    });
    return res.status(400).json({ error: 'Malicious content detected' });
  }

  next();
};

// Request size limiting
export const requestSizeLimit = (req: Request, res: Response, next: NextFunction) => {
  const maxSize = 50 * 1024 * 1024; // 50MB max request size
  
  if (req.headers['content-length']) {
    const contentLength = parseInt(req.headers['content-length']);
    if (contentLength > maxSize) {
      return res.status(413).json({ error: 'Request too large' });
    }
  }
  
  next();
};

// Security logging middleware
export const securityLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const method = req.method;
  const url = req.url;
  
  // Log security-relevant requests
  if (method !== 'GET' || url.includes('admin') || url.includes('auth')) {
    console.log(`[SECURITY] ${timestamp} - IP: ${ip} - ${method} ${url} - UA: ${userAgent}`);
  }
  
  next();
}; 