import { NextFunction, Request, Response } from 'express'

export default async function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  console.error('Error:', err)
  return res.status(500).json(err.message || 'Internal Server Error')
}
