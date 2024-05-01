import { NextFunction, Request, Response } from 'express'

export default async function errorHandler(
  err:
    | {
        statusCode?: number
        message?: string
      }
    | any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error('Error:', err)
  const statusCode = err.statusCode ? err.statusCode : 500
  const errorMessage = err.statusCode ? err.message : 'Something went wrong'
  return res.status(statusCode).json(errorMessage)
}
