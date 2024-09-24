import { NextFunction, Request, Response, Router } from 'express'
import { ExtendedRequest } from '@/types'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import {
  createLocation,
  deleteLocation,
  findAllLocations,
  findAllFreeLocations,
  findLocationById,
  getLocationNeighbours,
  findNeighbours,
  modifyLocation
} from '@services/location/location.service'

const locationRouter = Router()

locationRouter.get('/locations', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    const showJollyLocations = req.query.showJollyLocations as string
    const locationDetails = {
      warehouseId: req.query.warehouseId as string,
      available: (req.query.available as string) === 'false',
      showJollyLocations: showJollyLocations
    }
    res.status(200).json(await findAllLocations(req.userFromToken!, { page, pageSize }, locationDetails))
  } catch (error) {
    next(error)
  }
})

locationRouter.get('/locations/free', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    const showJollyLocations = req.query.showJollyLocations as string
    const locationDetails = {
      warehouseId: req.query.warehouseId as string,
      // available: (req.query.available as string) === 'false',
      mqEffective: req.query.mqEffective as string,
      showJollyLocations: showJollyLocations,
      free: req.query.free as string,
      type: req.query.type as string,
      companyId: req.query.companyId as string,
      cdc: req.query.cdc as string
    }
    res.status(200).json(await findAllFreeLocations(req.userFromToken!, { page, pageSize }, locationDetails))
  } catch (error) {
    next(error)
  }
})

locationRouter.get('/location/neighbours', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    const neighbourDetails = {
      neighbourPosition: req.query.neighbourPosition as string,
      count: req.query.count as string,
      warehouseId: req.query.warehouseId as string,
      exclude:  req.query.exclude as string,
      coordinates: req.query.coordinates as string
    }
    res.status(200).json(await findNeighbours(req.userFromToken!, { page, pageSize }, neighbourDetails))
  } catch (error) {
    next(error)
  }
})

locationRouter.get('/neighbours', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const neighbourDetails = {
      id: req.query.id as string,
      warehouseId: req.query.warehouseId as string,
      rightNeighbour: req.query.rightNeighbour as string,
      leftNeighbour: req.query.leftNeighbour as string
    }
    res.status(200).json(await getLocationNeighbours(neighbourDetails))
  } catch (error) {
    next(error)
  }
})

locationRouter.get('/locations/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const location = await findLocationById(req.params.id, req.userFromToken!)
    if (!location) {
      return res.status(404).json()
    }
    return res.status(200).json(location)
  } catch (error) {
    next(error)
  }
})

locationRouter.delete(
  '/locations/:id',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteLocation(req.params.id)
      res.status(200).send()
    } catch (error) {
      next(error)
    }
  }
)

locationRouter.patch(
  '/locations/:id',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        coordinates,
        note,
        fileIds,
        type,
        mqEffective,
        mqBillable,
        prefferedClient,
        clientToInvoice,
        cdc,
        monthlyCost,
        rightNeighbour,
        leftNeighbour,
        isLocationFull,
        warehouseId
      } = req.body
      res.status(200).json(
        await modifyLocation(req.params.id, {
          coordinates,
          note,
          fileIds,
          type,
          mqEffective,
          mqBillable,
          prefferedClient,
          clientToInvoice,
          cdc,
          monthlyCost,
          rightNeighbour,
          leftNeighbour,
          isLocationFull,
          warehouseId
        })
      )
    } catch (error) {
      next(error)
    }
  }
)

locationRouter.post('/locations/add', permissionMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      coordinates,
      warehouseId,
      note,
      type,
      mqEffective,
      mqBillable,
      prefferedClient,
      clientToInvoice,
      cdc,
      monthlyCost,
      rightNeighbour,
      leftNeighbour,
      isLocationFull
    } = req.body
    res.status(200).json(
      await createLocation({
        coordinates,
        warehouseId,
        note,
        type,
        mqEffective,
        mqBillable,
        prefferedClient,
        clientToInvoice,
        cdc,
        monthlyCost,
        rightNeighbour,
        leftNeighbour,
        isLocationFull
      })
    )
  } catch (error) {
    next(error)
  }
})

export default locationRouter
