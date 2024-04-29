import { Request } from 'express'
import { User } from '@prisma/client'

export type TokenInfo = {
  userId: string
  userName: string
  userRole: string
}

export type ExtendedRequest = Request & { userFromToken?: User | null }
