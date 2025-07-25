import { NextFunction, Request, Response, Router } from 'express'
import { hashPassword, isValidPassword } from '../../utils'
import prismaClient from '../../../prisma/client'
import { isActivationTokenExpired } from '../../services/activate/activate.service'
import { validatePassword, addPasswordToHistory } from '@/services/user/user.utils'
const activateRouter = Router()

activateRouter.post('/activate', async (req: Request, res: Response, next: NextFunction) => {
  const { confirmationToken, password } = req.body
  if (!confirmationToken) {
    return res.status(400).json('Something went wrong!')
  }
  
  try {
    const userConfirmation = await prismaClient.accountConfirmation.findFirst({ where: { token: confirmationToken } })
    
    if (!userConfirmation) {
      return res.status(400).json('Invalid token')
    }

    // Validate password with new requirements
    validatePassword(password);
    
    const whereFilter = { id: userConfirmation?.userId }

    if (isActivationTokenExpired(userConfirmation?.expiryDate)) {
      return res.status(400).json('Token is expired')
    }

    // Hash the password
    const hashedPassword = await hashPassword(password);

    // Update user with new password
    await prismaClient.user.update({
      where: whereFilter,
      data: {
        password: hashedPassword,
        isUserActive: true
      }
    })

    // Add password to history (for future password changes)
    await addPasswordToHistory(userConfirmation.userId, hashedPassword);

    // Delete the confirmation token
    await prismaClient.accountConfirmation.delete({ where: { id: userConfirmation?.id } })

    return res.status(200).json('Password created')
  } catch (err) {
    return next(err)
  }
})

export default activateRouter
