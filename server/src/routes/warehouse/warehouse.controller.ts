import { NextFunction, Request, Response, Router } from 'express'
import {
  createWarehouse,
  deleteWarehouse,
  findAllWarehouses,
  findOptionWarehouses,
  findWarehouseById,
  modifyWarehouse
} from '@services/warehouse/warehouse.service'
import { ExtendedRequest } from '@/types'
import permissionMiddleware from '@middlewares/permissionMiddleware'

const warehouseRouter = Router()

warehouseRouter.get('/warehouses', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    const withPremiereMagazines = req.query.withPremiereMagazines as string
    const clientCompanyId = req.query.clientCompanyId as string | undefined
    if (withPremiereMagazines && !clientCompanyId) {
      return next({ statusCode: 400, message: 'Both withPremiereMagazines and clientCompanyId should be used!' })
    }
    return res.status(200).json(
      await findAllWarehouses(
        req.userFromToken!,
        {
          page,
          pageSize
        },
        clientCompanyId,
        req.query.order as string,
        withPremiereMagazines
      )
    )
  } catch (error) {
    next(error)
  }
})

warehouseRouter.get('/optionWarehouses', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const clientCompanyId = req.query.clientCompanyId as string | undefined
    if (!clientCompanyId) {
      return next({ statusCode: 400, message: 'clientCompanyId should be used!' })
    }
    return res.status(200).json(
      await findOptionWarehouses(
        req.userFromToken!,
        clientCompanyId,
        req.query.orderBy as string
      )
    )
  } catch (error) {
    next(error)
  }
})

warehouseRouter.get('/warehouses/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const warehouse = await findWarehouseById(req.params.id, req.userFromToken!)
    if (!warehouse) {
      return res.status(404).send()
    }
    res.status(200).json(warehouse)
  } catch (error) {
    next(error)
  }
})

warehouseRouter.delete(
  '/warehouses/:id',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteWarehouse(req.params.id)
      res.status(200).json('Warehouse deleted')
    } catch (error) {
      next(error)
    }
  }
)

warehouseRouter.patch(
  '/warehouses/:id',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(200).json(await modifyWarehouse(req.params.id, req.body))
    } catch (error) {
      next(error)
    }
  }
)

warehouseRouter.post(
  '/warehouses/add',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, clientCompanyId, ...body } = req.body
      res.status(200).json(await createWarehouse({ name, clientCompanyId, ...body }))
    } catch (error) {
      next(error)
    }
  }
)

export default warehouseRouter
