import * as jwt from 'jsonwebtoken'
import { TokenInfo } from '@/types'
import * as bcrypt from 'bcrypt'
import prismaClient from '../../prisma/client'
import * as process from 'node:process'
import { Role, StorageObject, StorageObjectType } from '@prisma/client'
import * as console from 'node:console'
import fs from 'node:fs/promises'
import path from 'node:path'
import { filenameSplitter } from '@services/upload/upload.service'
import { updateLocationFullStatus, updateIsFreeLocationNeighbours} from '@/services/location/location.service'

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

export async function isValidPassword(rawPassword?: string, hashedPassword?: string) {
  if (!rawPassword || !hashedPassword) {
    return false
  }
  return bcrypt.compare(rawPassword, hashedPassword)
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
  const dimensionRegExp = /^/
  if (!dimensionRegExp.test(dimensions)) {
    throw { statusCode: 400, message: 'Invalid dimensions' }
  }
}

export function removeUndefined(obj: any) {
  Object.keys(obj).forEach((key) => obj[key] === undefined && delete obj[key])
}

export const SPECIAL_LOCATION_COORDINATES = '00-0000-000'
export const HARDCODED_PERMANENT_ADMIN_USERNAME = process.env.HARDCODED_PERMANENT_ADMIN_USERNAME as string
export const HARDCODED_PERMANENT_ADMIN_EMAIL = process.env.HARDCODED_PERMANENT_ADMIN_EMAIL as string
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
        email: HARDCODED_PERMANENT_ADMIN_EMAIL,
        password: await hashPassword(HARDCODED_PERMANENT_ADMIN_PASSWORD),
        role: Role.ADMIN,
        companyId: 'premiere',
        isUserActive: true
      }
    })
  }
}

export async function deleteFilesInStorageForEntity(
  entityType: 'storageObject' | 'storageObjectType' | 'pallet' | 'location',
  id: string
) {
  const files = await prismaClient.file.findMany({ where: { [`${entityType}Id`]: id } })
  
  // Delete files individually to handle missing files gracefully
  for (const file of files) {
    try {
      await fs.unlink(file.path)
    } catch (error: any) {
      // If file doesn't exist (ENOENT), just log it and continue
      if (error.code === 'ENOENT') {
        console.warn(`File not found, skipping deletion: ${file.path}`)
      } else {
        console.error(`Error deleting file ${file.path}:`, error)
      }
    }
  }
  
  try {
    // TODO: This should not be needed, as for the model it's set onDelete: Cascade, but it's not working.
    //  Can be improved later on
    await prismaClient.file.deleteMany({ where: { [`${entityType}Id`]: id } })
  } catch (error) {
    console.error('Could not delete file records from database', error)
  }
}

export async function getBase64FilesInStorageForEntity(
  entityType: 'storageObject' | 'storageObjectType' | 'pallet' | 'location',
  id: string
) {
  const files = await prismaClient.file.findMany({ where: { [`${entityType}Id`]: id } })
  try {
    return await Promise.all(
      files.map(async (file) => {
        // const fileContent = await fs.readFile(, 'base64')
        const fileName = path.basename(file.path).split(filenameSplitter).pop()
        return {
          id: file.id,
          name: fileName,
          path: file.path.split('/uploads/')[1]
        }
      })
    )
  } catch (error) {
    // throw { statusCode: 400, message: `Could not get files for ${entityType} with id ${id}` }
    return []
  }
}

export function categorizeByTypes(storageObjects: (StorageObject & { storageObjectType: StorageObjectType })[]) {
  const typesWithObjects: (StorageObjectType & { storageObject: StorageObject[] })[] = []
  storageObjects.forEach((storageObject) => {
    if (!typesWithObjects.find((t) => t.id === storageObject.storageObjectType.id)) {
      typesWithObjects.push({ ...storageObject.storageObjectType, storageObject: [] })
    }
    const index = typesWithObjects.findIndex((t) => t.id === storageObject.storageObjectType.id)
    const { storageObjectType, ...rest } = storageObject
    if (index !== null) {
      typesWithObjects[index].storageObject.push(rest)
      ;(typesWithObjects[index] as any).file = (storageObject as any).file ? (storageObject as any).file : []
    }
  })
  return typesWithObjects
}

export async function isLastStorageObjectInPallet(palletId: string): Promise<boolean> {
  const remainingObjectsCount = await prismaClient.storageObject.count({
    where: { palletId }
  })
  return remainingObjectsCount === 0
}

export async function checkFreeSpaceCreate(locationId: string, mqEffective: string) {
  const mqEffectiveToAdd = Number(mqEffective)
  if (isNaN(mqEffectiveToAdd)) {
    throw { statusCode: 400, message: 'Invalid mqEffective value' }
  }

  const location = await prismaClient.location.findUnique({
    where: { id: locationId }
  })

  if (!location) {
    throw { statusCode: 404, message: 'Location not found' }
  }

  const pallets = await prismaClient.pallet.findMany({
    where: { locationId: locationId },
    select: { mqEffective: true }
  })

  const availableSpace = calculateSpace(pallets, location.mqEffective)
  const status = updateLocationStatus(locationId, availableSpace, mqEffectiveToAdd)
  return status;
}

export async function checkFreeSpaceUpdate(locationId: string, palletId: string, mqEffective: string) {
  const mqEffectiveToAdd = Number(mqEffective)
  if (isNaN(mqEffectiveToAdd)) {
    throw { statusCode: 400, message: 'Invalid mqEffective value' }
  }

  const location = await prismaClient.location.findUnique({
    where: { id: locationId }
  })

  if (!location) {
    throw { statusCode: 404, message: 'Location not found' }
  }

  const pallets = await prismaClient.pallet.findMany({
    where: {
      locationId: locationId,
      id: { not: palletId }
    },
    select: { mqEffective: true }
  })

  const availableSpace = calculateSpace(pallets, location.mqEffective)
  return updateLocationStatus(locationId, availableSpace, mqEffectiveToAdd)
}

function calculateSpace(pallets: any, locationMqEffective: string | null) {
  const totalPalletsMqEffective = pallets.reduce((total: any, pallet: any) => {
    return total + Number(pallet.mqEffective)
  }, 0)

  const availableSpace = Number(locationMqEffective) - totalPalletsMqEffective
  return availableSpace;
}

async function updateLocationStatus(locationId: string, availableSpace: number, mqEffectiveToAdd: number) {
  if (availableSpace < mqEffectiveToAdd) {
    return false;
  }

  if (availableSpace === mqEffectiveToAdd) {
    // await updateLocationFullStatus(locationId, true)
    await updateIsFreeLocationNeighbours(locationId, false)
    return true;
  }

  if (availableSpace > mqEffectiveToAdd) {
    // await updateLocationFullStatus(locationId, false)
    await updateIsFreeLocationNeighbours(locationId, true)
    return true;
  }
}