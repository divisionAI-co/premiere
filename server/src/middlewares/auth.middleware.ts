import * as jwt from 'jsonwebtoken'
import { NextFunction, Response } from 'express'
import { ExtendedRequest, TokenInfo } from '../types'
import { findUserById } from '../services/user/user.service'

export default async function authMiddleware(req: ExtendedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization
    if (authHeader) {
      const token = authHeader.split(' ')[1]
      jwt.verify(token, process.env.JWT_SECRET as string, async (err, decodedToken) => {
        if (err) {
          console.error(err)
          return res.status(403).json('Unauthorized')
        }
        req.userFromToken = await findUserById((decodedToken as TokenInfo).userId)
        return next()
      })
    } else {
      return res.status(401).json('Access denied. No token provided.')
    }
  } catch (err) {
    return next(err)
  }
}
