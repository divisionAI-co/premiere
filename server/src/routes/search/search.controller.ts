import { NextFunction, Response, Router } from 'express'
import { search } from '@services/serach/search.service'
import { ExtendedRequest } from '@/types'

const searchRouter = Router()

searchRouter.get('/search', async (req: ExtendedRequest, res: Response, next: NextFunction) => {
  try {
    const {
      clientCompanyId,
      departmentId,
      warehouseId,
      name,
      flag
    }: {
      clientCompanyId?: string[] | string
      departmentId?: string[] | string
      warehouseId?: string[] | string
      name?: string
      flag?: boolean
    } = req.query
    const page = parseInt(req.query.page as string, 10) || 1
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10
    res.status(200).json(
      await search(
        req.userFromToken!,
        {
          clientCompanyId: clientCompanyId,
          departmentId,
          warehouseId,
          name,
          flag
        },
        { page, pageSize }
      )
    )
  } catch (error) {
    next(error)
  }
})

export default searchRouter
