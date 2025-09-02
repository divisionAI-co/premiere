import * as dotenv from 'dotenv'
import express, { Request, Response } from 'express'
import routes from '../src/routes'
import errorHandler from '../src/middlewares/errorHandler.middleware'
import { createPermanentAdmin } from '@/utils'
import { createDirectoriesForFiles } from '@services/upload/upload.service'

// Import our comprehensive security middlewares
import {
  securityHeaders,
  corsConfig,
  rateLimiter,
  authRateLimiter,
  speedLimiter,
  ipAllowlist,
  inputSanitization,
  requestSizeLimit,
  securityLogger
} from './middlewares/security.middleware'

// Import country blocking middleware
import { countryBlock, simpleCountryBlock } from './middlewares/countryBlock.middleware'

dotenv.config()
const app = express()

// Trust proxy for accurate IP detection (important for rate limiting and IP allowlisting)
// Use specific proxy configuration instead of 'true' for security
app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal'])

// Security middlewares in order of importance
app.use(securityLogger)        // Log security events first
app.use(simpleCountryBlock)   // Block specific countries using IP ranges
app.use(ipAllowlist)          // Block unauthorized IPs early
app.use(requestSizeLimit)     // Limit request size
app.use(securityHeaders)      // Apply security headers (replaces basic helmet)
app.use(corsConfig)           // CORS configuration (replaces basic cors)
app.use(speedLimiter)         // Slow down suspicious traffic
app.use(rateLimiter)          // General rate limiting
app.use(express.json({ limit: '10mb' }))  // Parse JSON with size limit
app.use(inputSanitization)    // WAF input validation

// Apply stricter rate limiting to auth endpoints
app.use('/api/authenticate', authRateLimiter)
app.use('/api/activate', authRateLimiter)

app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  next();
});

app.use('/uploads', express.static('uploads'));

app.get('/', (req: Request, res: Response) => {
  res.json({ status: 'API is running on /api' })
})
app.use(routes)
app.use(errorHandler)
const PORT = process.env.PORT || 3000
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is required')
  process.exit(1)
}
if (!process.env.EMAIL || !process.env.EMAIL_PASSWORD) {
  console.error('Please, configure an email and password to send emails to created users.')
  process.exit(1)
}
app.listen(PORT, async () => {
  await createPermanentAdmin()
  await createDirectoriesForFiles()
  console.log(`listening on port ${PORT}`)
  console.log(`http://localhost:${PORT}`)
})
