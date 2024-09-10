import { NextFunction, Request, Response, Router } from 'express'
import { ExtendedRequest } from '@/types'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import {
  createPallet,
  deletePallet,
  findAllPallets,
  findPalletsForObjects,
  findFlaggedPallets,
  findNotFlaggedPallets,
  findPalletById,
  modifyPallet
} from '@services/pallet/pallet.service'

const palletRouter = Router()

palletRouter.get('/pallets', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    if (!req.query.page || !req.query.pageSize) {
    }
    res
      .status(200)
      .json(
        await findAllPallets(
          req.userFromToken!,
          { page, pageSize },
          req.query.warehouseId as string | string[],
          req.query.department as string | string[],
          req.query.mqEffective as string,
          req.query.mqBillable as string,
          req.query.company as string | string[],
          req.query.cdc as string | string[]
        )
      )
  } catch (error) {
    next(error)
  }
})

palletRouter.get('/palletsForObjects', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    if (!req.query.page || !req.query.pageSize) {
    }
    res
      .status(200)
      .json(
        await findPalletsForObjects(
          req.userFromToken!,
          { page, pageSize },
          req.query.warehouseId as string | string[],
          req.query.department as string | string[],
          req.query.mqEffective as string,
          req.query.mqBillable as string,
          req.query.company as string | string[],
          req.query.cdc as string | string[]
        )
      )
  } catch (error) {
    next(error)
  }
})

palletRouter.get('/pallets/flagged', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res
      .status(200)
      .json(
        await findFlaggedPallets(
          req.userFromToken!,
          req.query.warehouseId as string | string[]
        )
      )
  } catch (error) {
    next(error)
  }
})

palletRouter.get('/pallets/unflagged', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res
      .status(200)
      .json(
        await findNotFlaggedPallets(
          req.userFromToken!,
          { page, pageSize },
          req.query.warehouseId as string | string[]
        )
      )
  } catch (error) {
    next(error)
  }
})

palletRouter.get('/pallets/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    const storageObjectTypeId = req.query.storageObjectCode as string | undefined
    const pallet = await findPalletById(
      req.params.id,
      { page, pageSize },
      req.userFromToken!,
      req.query.flag as string,
      storageObjectTypeId
    )
    res.status(200).json(pallet)
  } catch (error) {
    next(error)
  }
})

palletRouter.delete('/pallets/:id', permissionMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await deletePallet(req.params.id)
    res.status(200).send()
  } catch (error) {
    next(error)
  }
})

palletRouter.patch('/pallets/:id', permissionMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await modifyPallet(req.params.id, req.body))
  } catch (error) {
    next(error)
  }
})

palletRouter.post('/pallets/add', permissionMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      locationId,
      locationNeighbourId,
      dimension,
      mqEffective,
      mqBillable,
      isOccupiedBySingleObject,
      code,
      createdAt,
      note,
      cdc,
      clientId,
      departmentId
    } = req.body
    res.status(200).json(
      await createPallet({
        locationId,
        locationNeighbourId,
        dimension,
        isOccupiedBySingleObject,
        mqEffective,
        mqBillable,
        code,
        createdAt,
        note,
        cdc,
        clientId,
        departmentId
      })
    )
  } catch (error) {
    next(error)
  }
})

export default palletRouter
