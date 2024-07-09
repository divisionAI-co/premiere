import * as dotenv from 'dotenv'
import express, { Request, Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import routes from '../src/routes'
import errorHandler from '../src/middlewares/errorHandler.middleware'
import { createPermanentAdmin } from '@/utils'
import { createDirectoriesForFiles } from '@services/upload/upload.service'

dotenv.config()
const app = express()
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameAncestors: ["'self'", `${process.env.FRONTEND_URL}`], // Example allowing self and specific domain
    },
  },
}))

app.use(cors())
app.use(express.json())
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
