import { NextFunction, Request, Response, Router } from 'express'
import prismaClient from '../../../prisma/client'
// import { hashPassword, isValidPassword } from '../../utils'
// import prismaClient from '../../../prisma/client'
// import { isActivationTokenExpired } from '../../services/activate/activate.service'

enum CHANGE_LOCATION_TYPES {
  RECEIVE = 'RECEIVE',
  MOVE_OUT = 'MOVE_OUT'
}

const changeLocationRouter = Router()

changeLocationRouter.post('/changeLocation', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { objects, type, magazineId, clientId } = req.body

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

        await Promise.all(
          objects.map(async (element: string) => {
            await prismaClient.storageObject.update({
              where: { id: element },
              data: { palletId: palletId?.id, flag: false }
            })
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
        }[] = []

        await Promise.all(
          objects.map(async (id: string) => {
            const foundObject = await prismaClient.storageObject.findUnique({
              where: {
                id: id,
                AND: [
                  { company: clientId }
                  // Add additional conditions if needed
                ]
              }
            })

            if (foundObject) {
              objectsOfThisClient.push(foundObject)
            }
          })
        )

        await Promise.all(
          objectsOfThisClient.map(async (element) => {
            await prismaClient.storageObject.update({
              where: { id: element.id },
              data: { palletId: palletId?.id, flag: false }
            })
          })
        )

        break
      }
    }

    return res.status(200).json('Objects moved')
  } catch (err) {
    return next(err)
  }
})

export default changeLocationRouter
