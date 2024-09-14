import { Request } from 'express'
import { User } from '@prisma/client'

export type TokenInfo = {
  userId: string
  userName: string
  userRole: string
}

export type Location = {
  id: string
  coordinates: string
  leftNeighbour: string | null
  rightNeighbour: string | null
  warehouseId: string
  leftNeighbourId: string | null
  rightNeighbourId: string | null
}

export type ExtendedRequest = Request & { userFromToken?: User | null }
