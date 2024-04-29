import prismaClient from '../../../prisma/client'
import * as fs from 'node:fs/promises'
import path from 'node:path'

export async function saveFiles(
  storageObjectId: string,
  files:
    | {
        name: string
        data: string
      }[]
    | undefined
): Promise<{ id: string; path: string; storageObjectId: string | null }[]> {
  try {
    // Create an empty file record, nevertheless, as the prisma model does not allow optional lists
    if (!files) {
      return [await prismaClient.file.create({ data: { path: getFilePath(storageObjectId, '') } })]
    }
    const paths = await Promise.all(files.map((file) => saveFile(storageObjectId, file)))
    return await Promise.all(paths.map((path) => prismaClient.file.create({ data: { path } })))
  } catch (err) {
    console.error(err)
    throw new Error('Error saving files')
  }
}

async function saveFile(storageObjectId: string, file: { name: string; data: string }): Promise<string> {
  try {
    const filePath = getFilePath(storageObjectId, file.name)
    await fs.writeFile(filePath, Buffer.from(file.data, 'base64'), {
      encoding: 'utf8'
    })
    return filePath
  } catch (error) {
    console.error(error)
    throw new Error('Error saving file!')
  }
}

function getFilePath(storageObjectId: string, fileName: string): string {
  return path.join(__dirname, 'storageObjectFiles', storageObjectId, fileName)
}
