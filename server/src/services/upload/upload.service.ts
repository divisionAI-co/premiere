import multer, { FileFilterCallback } from 'multer'
import { Request } from 'express'
import path from 'node:path'
import fs from 'node:fs/promises'
import prismaClient from '../../../prisma/client'

const allowedEntities = ['storageObject', 'storageObjectType', 'pallet', 'location']
export const filenameSplitter = '__#__'
const storage = multer.diskStorage({
  // Do not specify a destination option.
  // Multer saves files as soon as they are received by the server.
  // If something goes wrong during processing, they are not deleted.
  // Using the build in fs module of node *AFTER* the processing is completed successfully can be used as a workaround.
  filename: (req, file, cb) => {
    cb(null, file.originalname)
  }
})

const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
    cb(null, true)
  } else {
    cb(new Error('Not an accepted file type'))
  }
}

const upload = multer({
  storage: storage,
  fileFilter: fileFilter
})

async function saveFilesInStorage(files: Express.Multer.File[], entity: string, id: string) {
  const filesToSave: Promise<void>[] = []
  const targetPaths: string[] = []
  for (const file of files) {
    const targetPath = path.join(
      __dirname,
      `../../../uploads/${entity}`,
      `${id}${filenameSplitter}${new Date(Date.now()).toISOString()}${filenameSplitter}${file.filename}`
    )
    filesToSave.push(fs.rename(file.path, targetPath))
    targetPaths.push(targetPath)
  }
  try {
    await Promise.all(filesToSave)
    return targetPaths
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Error saving files!' }
  }
}

async function saveFiles(id: string, entity: string, files: Express.Multer.File[] | undefined) {
  if (!files) {
    return
  }
  if (!allowedEntities.includes(entity)) {
    throw { statusCode: 400, message: 'Not a valid entity' }
  }
  const maxFilesAllowed = entity === 'storageObjectType' ? 4 : 2
  if (files.length > maxFilesAllowed) {
    throw { statusCode: 400, message: `No more than ${maxFilesAllowed} files are allowed for ${entity}!` }
  }
  return prismaClient.$transaction(async () => {
    const targetPaths = await saveFilesInStorage(files, entity, id)
    return prismaClient.file.createMany({
      data: targetPaths.map((targetPath) => ({
        path: targetPath,
        [`${entity}Id`]: id
      }))
    })
  })
}

async function createDirectoriesForFiles() {
  for (const entity of allowedEntities) {
    const directoryPath = path.resolve(__dirname, `${process.cwd()}/uploads/${entity}`)
    try {
      await fs.access(directoryPath)
    } catch (error: unknown) {
      const err = error as NodeJS.ErrnoException
      if (err.code === 'ENOENT') {
        console.log('Creating directories for saving files!')
        await fs.mkdir(directoryPath, { recursive: true })
      } else {
        throw error
      }
    }
  }
}

export { upload, saveFiles, createDirectoriesForFiles }
