import { NextFunction, Request, Response, Router } from 'express'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import { ExtendedRequest } from '@/types'
import {
  createStorageObjectType,
  deleteStorageObjectTypeById,
  findAllStorageObjectTypes,
  findStorageObjectTypeById,
  modifyStorageObjectType
} from '@services/storageObjectType/storageObjectType.service'

const storageObjectTypeRouter = Router()

storageObjectTypeRouter.get('/storageObjectTypes', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res.status(200).json(
      await findAllStorageObjectTypes(
        req.userFromToken!,
        {
          page,
          pageSize
        },
        req.query.flag as string
      )
    )
  } catch (error) {
    next(error)
  }
})

storageObjectTypeRouter.get(
  '/storageObjectTypes/:id',
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const storageObjectType = await findStorageObjectTypeById(req.params.id, req.userFromToken!)
      if (!storageObjectType) {
        return res.status(404).send()
      }
      res.status(200).json(storageObjectType)
    } catch (error) {
      next(error)
    }
  }
)

storageObjectTypeRouter.delete(
  '/storageObjectTypes/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteStorageObjectTypeById(req.params.id)
      return res.status(200).send()
    } catch (error) {
      next(error)
    }
  }
)

storageObjectTypeRouter.patch(
  '/storageObjectTypes/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const { name, eanCode, description, dimensions, quantityType, fileIds } = req.body
      res.status(200).json(
        await modifyStorageObjectType(req.params.id, {
          name,
          eanCode,
          description,
          dimensions,
          quantityType,
          fileIds
        })
      )
    } catch (error) {
      next(error)
    }
  }
)

storageObjectTypeRouter.post(
  '/storageObjectTypes/add',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, eanCode, description, dimensions, quantityType } = req.body
      return res.status(201).json(
        await createStorageObjectType({
          name,
          eanCode,
          description,
          dimensions,
          quantityType
        })
      )
    } catch (error) {
      next(error)
    }
  }
)

export default storageObjectTypeRouter
