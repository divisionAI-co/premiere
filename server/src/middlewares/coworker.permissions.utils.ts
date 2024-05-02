import { NextFunction, Response } from 'express'
import prismaClient from '../../prisma/client'
import { ExtendedRequest } from '@/types'
import { Role } from '@prisma/client'

async function validatePermissionsForStorageObject(req: ExtendedRequest, res: Response, next: NextFunction) {
  const storageObjectId = req.path.split('/')[2]
  if (storageObjectId !== 'add') {
    if (
      await prismaClient.storageObject.findUnique({
        where: {
          id: storageObjectId,
          department: { clientCompany: { coworker: { some: { id: { equals: req.userFromToken?.id } } } } }
        }
      })
    ) {
      return next()
    }
  } else {
    if (
      await prismaClient.department.findUnique({
        where: {
          id: req.body.departmentId,
          clientCompany: { coworker: { some: { id: { equals: req.userFromToken?.id } } } }
        }
      })
    ) {
      return next()
    }
  }
  return res.status(401).json('Access denied')
}

async function validatePermissionsForStorageObjectTypes(req: ExtendedRequest, res: Response, next: NextFunction) {
  if (req.userFromToken?.role !== Role.COWORKER) {
    return res.status(401).json('Access denied')
  }
  return next()
}

async function validatePermissionsForLocation(req: ExtendedRequest, res: Response, next: NextFunction) {
  if (req.userFromToken?.role !== Role.COWORKER) {
    return res.status(401).json('Access denied')
  }
  return next()
}

async function validatePermissionsForPallet(req: ExtendedRequest, res: Response, next: NextFunction) {
  if (req.userFromToken?.role !== Role.COWORKER) {
    return res.status(401).json('Access denied')
  }
  return next()
}

async function validatePermissionsForUser(req: ExtendedRequest, res: Response, next: NextFunction) {
  const userId = req.path.split('/')[2]
  if (userId !== 'add') {
    if (
      await prismaClient.user.findUnique({
        where: {
          id: userId,
          role: Role.CLIENT,
          department: {
            some: {
              clientCompany: { coworker: { some: { id: { equals: req.userFromToken?.id } } } }
            }
          }
        }
      })
    ) {
      return next()
    }
  } else {
    const { role, departmentIds } = req.body
    if (!departmentIds) {
      throw { statusCode: 400, message: 'Department ids are required!' }
    }
    const roleFromRequest = Role[role as Role]
    if (!roleFromRequest) {
      throw { statusCode: 400, message: 'Invalid role!' }
    }
    if (roleFromRequest === Role.CLIENT) {
      if (
        await prismaClient.department.findMany({
          where: {
            id: { in: departmentIds },
            clientCompany: { coworker: { some: { id: req.userFromToken?.id } } }
          }
        })
      ) {
        return next()
      }
    }
  }
  return res.status(401).json('Access denied')
}

export {
  validatePermissionsForStorageObject,
  validatePermissionsForStorageObjectTypes,
  validatePermissionsForLocation,
  validatePermissionsForPallet,
  validatePermissionsForUser
}
