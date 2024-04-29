import { Role, State, User } from '@prisma/client'
import prismaClient from '../../../prisma/client'
import { removeUndefined } from '@/utils'
import { saveFiles } from '@services/storageObject/files.utils'
import { v4 as uuidv4 } from 'uuid'

async function findAllStorageObjects(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  }
) {
  let whereFilter = {}
  if (Role.ADMIN == userFromToken.role) {
  }
  if (Role.COWORKER == userFromToken.role) {
    whereFilter = {
      department: {
        clientCompany: {
          coworker: { some: { id: { equals: userFromToken.id } } }
        }
      }
    }
  }
  if (Role.CLIENT == userFromToken.role) {
    whereFilter = {
      department: {
        clients: { some: { id: { equals: userFromToken.id } } }
      }
    }
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const storageObjects = await prismaClient.storageObject.findMany({ skip, take, where: whereFilter })
  const totalCount = await prismaClient.storageObject.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: storageObjects }
}

async function findStorageObjectById(id: string, userFromToken: User) {
  if (Role.ADMIN == userFromToken.role) {
    return prismaClient.storageObject.findUnique({ where: { id } })
  }
  if (Role.COWORKER == userFromToken.role) {
    return prismaClient.storageObject.findUnique({
      where: {
        id: id,
        department: {
          clientCompany: { coworker: { some: { id: { equals: userFromToken.id } } } }
        }
      }
    })
  }
  if (Role.CLIENT == userFromToken.role) {
    return prismaClient.storageObject.findUnique({
      where: {
        id,
        department: {
          clients: { some: { id: { equals: userFromToken.id } } }
        }
      }
    })
  }
}

async function deleteStorageObjectById(id: string) {
  return prismaClient.storageObject.delete({ where: { id } })
}

async function modifyStorageObject(
  id: string,
  modifiedStorageObject: {
    name?: string
    note?: string
    description?: string
    quantity?: number
    state?: State
    origin?: string
    company?: string
    palletId?: string
    storageObjectTypeId?: string
    flag?: boolean
  }
) {
  try {
    removeUndefined(modifiedStorageObject)
    return await prismaClient.storageObject.update({ where: { id }, data: { ...modifiedStorageObject } })
  } catch (error) {
    console.error(error)
    throw new Error('Could not modify Storage Object')
  }
}

async function createStorageObject(storageObject: {
  name: string
  note?: string
  description?: string
  quantity: number
  state: State
  origin?: string
  company?: string
  palletId: string
  departmentId: string
  storageObjectTypeId: string
  files?: { name: string; data: string }[]
}) {
  if (
    !storageObject.name ||
    !storageObject.quantity ||
    !storageObject.state ||
    !storageObject.palletId ||
    !storageObject.departmentId ||
    !storageObject.storageObjectTypeId
  ) {
    throw new Error('Missing required fields')
  }
  if (storageObject.files && storageObject.files.length > 2) {
    throw new Error('Only two files can be uploaded!')
  }
  const department = await prismaClient.department.findUnique({ where: { id: storageObject.departmentId } })
  if (!department) {
    throw new Error('Department with this id does not exists!')
  }
  const storageObjectType = await prismaClient.storageObjectType.findUnique({
    where: { id: storageObject.storageObjectTypeId }
  })
  if (!storageObjectType) {
    throw new Error('Storage ObjectType with this id does not exists!')
  }
  const pallet = await prismaClient.pallet.findUnique({ where: { id: storageObject.palletId } })
  if (!pallet) {
    throw new Error('Pallet with this id does not exists!')
  }
  if (pallet.isOccupiedBySingleObject && (await prismaClient.storageObject.count({ where: { palletId: pallet.id } }))) {
    throw new Error('This pallet can be used by only one storage object!')
  }
  try {
    removeUndefined(storageObject)
    return await prismaClient.$transaction(async () => {
      const id = uuidv4()
      const savedFiles = await saveFiles(id, storageObject.files)
      const connectFilesQuery = { files: { connect: savedFiles.map((f) => ({ id: f.id })) } }
      return prismaClient.storageObject.create({
        data: {
          id,
          ...storageObject,
          ...connectFilesQuery
        }
      })
    })
  } catch (error) {
    console.error(error)
    throw new Error('Could not create Storage Object')
  }
}

export {
  findAllStorageObjects,
  findStorageObjectById,
  deleteStorageObjectById,
  modifyStorageObject,
  createStorageObject
}
