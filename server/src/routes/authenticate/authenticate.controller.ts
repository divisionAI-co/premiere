import { NextFunction, Request, Response, Router } from 'express'
import { createJwtToken, isValidPassword } from '../../utils'
import { findUserByEmail, findUserByUsername } from '../../services/user/user.service'
import { isAccountLocked, handleFailedLogin, resetFailedLoginAttempts } from '../../services/user/user.utils'

const authRouter = Router()

authRouter.post('/authenticate', async (req: Request, res: Response, next: NextFunction) => {
  const { username, password } = req.body
  if (!username || !password) {
    return res.status(401).json('Username and password are required!')
  }
  try {
    const user = await findUserByEmail(username)
    if (!user) {
      return res.status(400).json(`Either the username or password is not correct!`)
    }

    // Check if account is locked
    if (await isAccountLocked(user.id)) {
      return res.status(423).json('Account is temporarily locked due to too many failed login attempts. Please try again later.')
    }

    // Validate password
    if (!(await isValidPassword(password, user.password!))) {
      // Handle failed login attempt
      await handleFailedLogin(user.id)
      return res.status(400).json(`Either the username or password is not correct!`)
    }

    if (!user.isUserActive) {
      return res.status(400).json('Check if user exists or should be activated')
    }

    // Reset failed login attempts on successful login
    await resetFailedLoginAttempts(user.id)

    const token = createJwtToken({
      userId: user.id,
      userRole: user.role,
      userName: user.username
    })
    return res.status(200).json({ token })
  } catch (err) {
    return next(err)
  }
})

export default authRouter
