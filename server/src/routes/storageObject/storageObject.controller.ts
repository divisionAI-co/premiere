import { NextFunction, Request, Response, Router } from 'express'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import { ExtendedRequest } from '@/types'
import {
  createStorageObject,
  deleteStorageObjectById,
  findAllStorageObjects,
  findStorageObjectById,
  modifyStorageObject
} from '@services/storageObject/storageObject.service'
import { State } from '@prisma/client'
import {formatDateToRandomISO} from '../../utils/date'

const storageObjectRouter = Router()

storageObjectRouter.get('/storageObjects', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res.status(200).json(await findAllStorageObjects(req.userFromToken!, { page, pageSize }))
  } catch (error) {
    next(error)
  }
})

storageObjectRouter.get('/storageObjects/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const storageObject = await findStorageObjectById(req.params.id, req.userFromToken!)
    if (!storageObject) {
      return res.status(404).send()
    }
    res.status(200).json(storageObject)
  } catch (error) {
    next(error)
  }
})

storageObjectRouter.delete(
  '/storageObjects/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteStorageObjectById(req.params.id)
      res.status(200).send()
    } catch (error) {
      next(error)
    }
  }
)

storageObjectRouter.patch(
  '/storageObjects/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const {
        cdc,
        society,
        reserved,
        contactPerson,
        name,
        note,
        description,
        company,
        departmentId,
        quantity,
        state,
        origin,
        storageObjectTypeId,
        palletId,
        flag,
        fileIds,
        entryDate,
        lastMovementDate,
      } = req.body
      if (state && !State[state as State]) {
        return next(new Error('Invalid state'))
      }

       let formattedEntryDate = entryDate;
       if (entryDate) {
         try {
           formattedEntryDate = formatDateToRandomISO(entryDate);
         } catch (error) {
           return next(new Error('Invalid entryDate format'));
         }
       }

       let formattedLastMovementDate = lastMovementDate;
        if (lastMovementDate) {
          try {
            formattedLastMovementDate = formatDateToRandomISO(lastMovementDate);
          } catch (error) {
            return next(new Error('Invalid lastMovementDate format'));
          }
        }

      res.status(200).json(
        await modifyStorageObject(req.params.id, {
          name,
          cdc,
          society,
          reserved,
          contactPerson,
          note,
          description,
          company,
          departmentId,
          quantity,
          state,
          origin,
          storageObjectTypeId,
          palletId,
          flag,
          fileIds,
          entryDate: formattedEntryDate,
          lastMovementDate: formattedLastMovementDate,
        })
      )
    } catch (error) {
      next(error)
    }
  }
)

storageObjectRouter.post(
  '/storageObjects/add',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        name,
        note,
        description,
        company,
        quantity,
        state,
        origin,
        storageObjectTypeId,
        palletId,
        departmentId,
        cdc,
        society,
        reserved,
        contactPerson,
        entryDate,
        lastMovementDate,
      } = req.body
      if (state && !State[state as State]) {
        return next(new Error('Invalid state'))
      }
      let formattedEntryDate = entryDate;
      let formattedLastMovementDate = lastMovementDate;
      if (entryDate) {
        try {
          formattedEntryDate = formatDateToRandomISO(entryDate);
          formattedLastMovementDate = formatDateToRandomISO(lastMovementDate);
        } catch (error) {
          return next(new Error('Invalid entryDate format'));
        }
      }

      res.status(201).json(
        await createStorageObject({
          name,
          note,
          description,
          company,
          quantity,
          state: State[state as State],
          origin,
          storageObjectTypeId,
          palletId,
          departmentId,
          cdc,
          society,
          reserved,
          contactPerson,
          entryDate: formattedEntryDate,
          lastMovementDate: formattedLastMovementDate,
        })
      )
    } catch (error) {
      next(error)
    }
  }
)

export default storageObjectRouter
