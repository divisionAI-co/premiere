import { NextFunction, Request, Response, Router } from 'express'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import { ExtendedRequest } from '@/types'
import {
  createClientCompany,
  deleteClientCompany,
  findAllClientCompanies,
  findClientCompanyById,
  getClientCompanyReport,
  modifyClientCompany,
  getClientCompanyReportSecond
} from '@services/clientCompany/clientCompany.service'

const clientCompanyRouter = Router()

clientCompanyRouter.get('/clientCompanies', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res
      .status(200)
      .json(await findAllClientCompanies(req.userFromToken!, { page, pageSize }, req.query.order as string))
  } catch (error) {
    next(error)
  }
})

clientCompanyRouter.get('/clientCompanies/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await findClientCompanyById(req.params.id, req.userFromToken!))
  } catch (error) {
    next(error)
  }
})

clientCompanyRouter.delete(
  '/clientCompanies/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteClientCompany(req.params.id)
      res.status(200).json('Client company deleted!')
    } catch (error) {
      next(error)
    }
  }
)

clientCompanyRouter.patch(
  '/clientCompanies/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const { name, code, gucciShowroom } = req.body
      res.status(200).json(await modifyClientCompany(req.params.id, { name, code, gucciShowroom }))
    } catch (error) {
      next(error)
    }
  }
)

clientCompanyRouter.post(
  '/clientCompanies/add',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, code, gucciShowroom } = req.body
      res.status(201).json(await createClientCompany({ name, code, gucciShowroom }))
    } catch (error) {
      next(error)
    }
  }
)

clientCompanyRouter.get(
  '/clientCompaniesReports',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(201).json(await getClientCompanyReport(req.query))
    } catch (error) {
      next(error)
    }
  }
)

clientCompanyRouter.get(
  '/clientCompaniesReports/second',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(201).json(await getClientCompanyReportSecond(req.query))
    } catch (error) {
      next(error)
    }
  }
)

export default clientCompanyRouter
