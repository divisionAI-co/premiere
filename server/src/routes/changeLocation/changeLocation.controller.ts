import { NextFunction, Request, Response, Router } from 'express'
import prismaClient from '../../../prisma/client'

enum CHANGE_LOCATION_TYPES {
  RECEIVE = 'RECEIVE',
  MOVE_OUT = 'MOVE_OUT',
  MOVE_FLAGGED_PALLETS = 'MOVE_FLAGGED_PALLETS'
}

const changeLocationRouter = Router()

changeLocationRouter.post('/changeLocation', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { objects, type, magazineId, clientId, pallets } = req.body

    switch (type) {
      case CHANGE_LOCATION_TYPES.RECEIVE: {
        // We are receiving objects so we should move them inside the 00-000-000 pallet of the magazine

        const jollyLocationId = await prismaClient.location.findFirst({
          where: {
            warehouseId: magazineId
          }
        })

        const palletId = await prismaClient.pallet.findFirst({
          where: {
            locationId: jollyLocationId?.id
          }
        })

        // Get information for the objects we are trying to move
        const currentObjects = await Promise.all(
          objects.map(async (element: string) => {
            return await prismaClient.storageObject.findUnique({
              where: { id: element },
              include: {
                pallet: {
                  include: {
                    location: {
                      include: {
                        warehouse: {
                          select: {
                            name: true,
                            clientCompanyId: true
                          }
                        }
                      }
                    }
                  }
                }
              }
            })
          })
        )

        await Promise.all(
          currentObjects.map(async (element: { id: string }, ind: number) => {
            // If client companyId of the warehouse is null means that the object is inside a premiere warehouse
            // @ts-expect-error-error
            if (element?.pallet?.location?.warehouse?.clientCompanyId == null) return
            const update = {
              where: { id: element.id },
              data: {
                palletId: palletId?.id,
                flag: false,
                origin: currentObjects[ind]?.pallet?.location?.warehouse.name,
                lastMovementDate: new Date().toISOString()
              }
            }
            await prismaClient.storageObject.update(update)
          })
        )

        break
      }
      case CHANGE_LOCATION_TYPES.MOVE_OUT: {
        // We are receiving objects so we should move them inside the 00-000-000 pallet of the magazine

        if (!clientId || !magazineId) {
          throw { status: 400, message: 'Please provide cliend and magazine id' }
        }

        const jollyLocationId = await prismaClient.location.findFirst({
          where: {
            warehouseId: magazineId
          }
        })

        const palletId = await prismaClient.pallet.findFirst({
          where: {
            locationId: jollyLocationId?.id
          }
        })

        const objectsOfThisClient: {
          id: string
          pallet: {
            location: {
              warehouse: {
                name: string
              }
            }
          } | null
        }[] = []

        await Promise.all(
          objects.map(async (id: string) => {
            const foundObject = await prismaClient.storageObject.findUnique({
              where: {
                id: id,
                AND: [{ company: clientId }]
              },
              include: {
                pallet: {
                  include: {
                    location: {
                      include: {
                        warehouse: {
                          select: {
                            clientCompanyId: true,
                            name: true
                          }
                        }
                      }
                    }
                  }
                }
              }
            })

            if (foundObject) {
              objectsOfThisClient.push(foundObject)
            }
          })
        )

        // Do not move object if it is already at client's location

        await Promise.all(
          objectsOfThisClient.map(async (element) => {
            const udpated = {
              palletId: palletId?.id,
              flag: false,
              origin: element?.pallet && element?.pallet?.location?.warehouse?.name,
              lastMovementDate: new Date().toISOString()
            }
            // If client companyId of the warehouse is not null means that the object is inside a client's magazine
            // @ts-expect-error-err
            if (element?.pallet && element?.pallet?.location && element?.pallet?.location?.warehouse && element?.pallet?.location?.warehouse?.clientCompanyId != null) return
            await prismaClient.storageObject.update({
              where: { id: element.id },
              data: udpated
            })
          })
        )

        break
      }
      case CHANGE_LOCATION_TYPES.MOVE_FLAGGED_PALLETS: {
        if (!pallets || !magazineId) return

        const jollyLocationId = await prismaClient.location.findFirst({
          where: {
            warehouseId: magazineId
          }
        })

        await Promise.all(
          pallets.map(async (id: string) => {
            await prismaClient.pallet.update({
              where: { id },
              data: { locationId: jollyLocationId?.id }
            })
          })
        )
      }
    }

    return res.status(200).json('Objects moved')
  } catch (err) {
    return next(err)
  }
})

export default changeLocationRouter
