import { NextFunction, Request, Response, Router } from 'express'
import { hashPassword, isValidPassword } from '../../utils'
import prismaClient from '../../../prisma/client'
import { isActivationTokenExpired } from '../../services/activate/activate.service'

const activateRouter = Router()

activateRouter.post('/activate', async (req: Request, res: Response, next: NextFunction) => {
  const { confirmationToken, password } = req.body
  if (!confirmationToken) {
    return res.status(400).json('Something went wrong!')
  }

  if (!isValidPassword(password)) {
    return res.status(400).json('Password is incorrect')
  }
  try {
    const userConfirmation = await prismaClient.accountConfirmation.findFirst({ where: { token: confirmationToken } })

    const whereFilter = { id: userConfirmation?.userId }

    if (isActivationTokenExpired(userConfirmation?.expiryDate)) {
      return res.status(400).json('Token is expired')
    }

    await prismaClient.user.update({
      where: whereFilter,
      data: {
        password: await hashPassword(password),
        isUserActive: true
      }
    })

    await prismaClient.accountConfirmation.delete({ where: { id: userConfirmation?.id } })

    return res.status(200).json('Password created')
  } catch (err) {
    return next(err)
  }
})

export default activateRouter
