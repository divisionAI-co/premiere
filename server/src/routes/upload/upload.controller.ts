import { NextFunction, Response, Router } from 'express'
import { ExtendedRequest } from '@/types'
import { saveFiles, upload } from '@services/upload/upload.service'

const uploadRouter = Router()

uploadRouter.post(
  '/upload',
  upload.array('files', 4),
  async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try {
      await saveFiles(req.query.id as string, req.query.entity as string, req.files as Express.Multer.File[])
      return res.status(200).json()
    } catch (error) {
      console.error(error)
      next(error)
    }
  }
)

export default uploadRouter
