import * as jwt from 'jsonwebtoken'
import { TokenInfo } from '../types'
import * as bcrypt from 'bcrypt'
import prismaClient from '../../prisma/client'
import * as process from 'node:process'
import { Role } from '@prisma/client'
import * as console from 'node:console'

const ONE_HOUR_IN_SECONDS = 3600

export function createJwtToken(userdata: TokenInfo): string {
  const secret = process.env.JWT_SECRET as string
  return jwt.sign(userdata, secret, {
    expiresIn: ONE_HOUR_IN_SECONDS
  })
}

export async function hashPassword(rawPassword: string) {
  return await bcrypt.hash(rawPassword, bcrypt.genSaltSync())
}

export async function isValidPassword(rawPassword: string, hashedPassword: string) {
  return await bcrypt.compare(rawPassword, hashedPassword)
}

export async function getCoworkerClientCompaniesIds(id: string) {
  return (
    await prismaClient.clientCompany.findMany({
      where: {
        coworker: {
          some: { id }
        }
      }
    })
  ).map((c) => c.id)
}

export function validateDimensions(dimensions: string) {
  const dimensionRegExp = /^\d+x\d+x\d+$/
  if (!dimensionRegExp.test(dimensions)) {
    throw new Error('Invalid dimensions')
  }
}

export function removeUndefined(obj: any) {
  Object.keys(obj).forEach((key) => obj[key] === undefined && delete obj[key])
}

export const SPECIAL_LOCATION_COORDINATES = '00-000-000'
export const HARDCODED_PERMANENT_ADMIN_USERNAME = process.env.HARDCODED_PERMANENT_ADMIN_USERNAME as string
export const HARDCODED_PERMANENT_ADMIN_PASSWORD = process.env.HARDCODED_PERMANENT_ADMIN_PASSWORD as string

export async function createPermanentAdmin() {
  if (!HARDCODED_PERMANENT_ADMIN_PASSWORD || !HARDCODED_PERMANENT_ADMIN_PASSWORD) {
    console.error(
      'Could not find permanent admin credentials. Please, make sure you provide them before starting the application'
    )
    process.exit(1)
  }
  const user = await prismaClient.user.findUnique({ where: { username: HARDCODED_PERMANENT_ADMIN_USERNAME } })
  if (!user) {
    console.log('Creating permanent admin...')
    await prismaClient.user.create({
      data: {
        username: HARDCODED_PERMANENT_ADMIN_USERNAME,
        password: await hashPassword(HARDCODED_PERMANENT_ADMIN_PASSWORD),
        role: Role.ADMIN
      }
    })
  }
}
