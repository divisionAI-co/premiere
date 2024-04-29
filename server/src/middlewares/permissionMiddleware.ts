import { NextFunction, Response } from 'express'
import { ExtendedRequest } from '@/types'
import { Role } from '@prisma/client'
import {
  validatePermissionsForLocation,
  validatePermissionsForPallet,
  validatePermissionsForStorageObject,
  validatePermissionsForStorageObjectTypes,
  validatePermissionsForUser
} from '@middlewares/coworker.permissions.utils'

export default async function permissionMiddleware(req: ExtendedRequest, res: Response, next: NextFunction) {
  try {
    const role = req?.userFromToken?.role
    if (role === Role.COWORKER) {
      if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) {
        return res.status(401).send('Access denied.')
      }
      const path = req.path.split('/')[1]
      switch (path) {
        case 'storageObjects':
          return await validatePermissionsForStorageObject(req, res, next)
        case 'storageObjectTypes':
          return await validatePermissionsForStorageObjectTypes(req, res, next)
        case 'locations':
          return await validatePermissionsForLocation(req, res, next)
        case 'pallets':
          return await validatePermissionsForPallet(req, res, next)
        case 'users':
          return await validatePermissionsForUser(req, res, next)
        default:
          return res.status(401).send('Access denied.')
      }
    } else if (role !== Role.ADMIN) {
      return res.status(401).json('Access denied. Admin permission required.')
    } else {
      return next()
    }
  } catch (err) {
    return next(err)
  }
}
