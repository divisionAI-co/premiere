import { NextFunction, Request, Response, Router } from 'express'
import permissionMiddleware from '@middlewares/permissionMiddleware'
import {
  createUser,
  deleteUserById,
  findAllUsersByPermission,
  findUserByIdByPermission,
  modifyUser,
  resetPassword
} from '@services/user/user.service'
import { ExtendedRequest } from '@/types'

const userRouter = Router()

userRouter.get('/users', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res.status(200).json(
      await findAllUsersByPermission(
        req.userFromToken!,
        {
          page,
          pageSize
        },
        req.query.clientCompanyId as string,
        req.query.order as string
      )
    )
  } catch (error) {
    next(error)
  }
})

userRouter.get('/users/:id', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await findUserByIdByPermission(req.params.id, req.userFromToken!)
    if (!user) {
      return res.status(404).send()
    }
    res.status(200).json(user)
  } catch (error) {
    next(error)
  }
})

userRouter.delete(
  '/users/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteUserById(req.params.id)
      res.status(200).json('Coworker deleted!')
    } catch (error) {
      next(error)
    }
  }
)

userRouter.patch(
  '/users/:id',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      const { username, email, password, role, departmentIds, clientCompanyIds } = req.body
      res
        .status(200)
        .json(await modifyUser(req.params.id, { username, email, password, role, departmentIds, clientCompanyIds, password }))
    } catch (error) {
      next(error)
    }
  }
)

userRouter.patch(
  '/users/resetPassword',
  permissionMiddleware,
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await resetPassword(req.body.userId)
      res.status(200).send()
    } catch (error) {
      next(error)
    }
  }
)

userRouter.post('/users/add', permissionMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, email, password, role, departmentIds, clientCompanyIds, companyId } = req.body
    res
      .status(201)
      .json(await createUser({ username, email, password, role, departmentIds, clientCompanyIds, companyId }))
  } catch (error) {
    next(error)
  }
})

export default userRouter
