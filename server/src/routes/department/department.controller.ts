import { NextFunction, Request, Response, Router } from 'express'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import { ExtendedRequest } from '@/types'
import {
  createDepartment,
  deleteDepartmentById,
  findAllDepartments,
  findDepartmentById,
  modifyDepartment
} from '@services/department/department.service'

const departmentRouter = Router()

departmentRouter.get('/departments', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  if (!req.query.clientCompanyId) {
    return next(new Error('Please provide a companyClientId'))
  }
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res.status(200).json(
      await findAllDepartments(
        req.query.clientCompanyId as string,
        {
          page,
          pageSize
        },
        req.userFromToken!,
        req.query.order as string
      )
    )
  } catch (error) {
    next(error)
  }
})

departmentRouter.get('/departments/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await findDepartmentById(req.params.id, req.userFromToken!))
  } catch (error) {
    next(error)
  }
})

departmentRouter.delete(
  '/departments/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteDepartmentById(req.params.id)
      res.status(200).send()
    } catch (error) {
      next(error)
    }
  }
)

departmentRouter.patch(
  '/departments/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const { name } = req.body
      res.status(200).json(await modifyDepartment(req.params.id, { name }))
    } catch (error) {
      next(error)
    }
  }
)

departmentRouter.post(
  '/departments/add',
  permissionMiddleware,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, clientCompanyId } = req.body
      res.status(201).json(await createDepartment({ name, clientCompanyId }))
    } catch (error) {
      next(error)
    }
  }
)

export default departmentRouter
