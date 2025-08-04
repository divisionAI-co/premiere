import {
  deleteFilesInStorageForEntity,
  getBase64FilesInStorageForEntity,
  removeUndefined,
  validateDimensions
} from '@/utils'
import { QuantityType, Role, User } from '@prisma/client'
import { generateEanCodeAndSave } from '@services/storageObjectType/storageObjectType.utils'
import fs from 'fs/promises'
import prismaClient from '../../../prisma/client'

const includes = {
  storageObject: {
    select: {
      id: true,
      name: true,
      note: true,
      description: true,
      company: true,
      quantity: true,
      state: true,
      entryDate: true,
      origin: true,
      updatedAt: true,
      flag: true,
      cdc: true,
      society: true,
      reserved: true,
      contactPerson: true,
      lastMovementDate: true,
      pallet: {
        select: {
          location: {
            select: {
              coordinates: true,
              warehouse: true
            }
          },
          code: true,
          id: true
        }
      },
      department: {
        select: { id: true, name: true, clientCompany: { select: { id: true, name: true, code: true } } }
      }
    }
  },
  clientStorageObject: {
    select: {
      id: true,
      name: true,
      note: true,
      description: true,
      company: true,
      quantity: true,
      state: true,
      entryDate: true,
      lastMovementDate: true,
      origin: true,
      updatedAt: true,
      flag: true,
      cdc: true,
      society: true,
      reserved: true,
      contactPerson: true,
      department: {
        select: { id: true, name: true, clientCompany: { select: { id: true, name: true, code: true } } }
      },
      warehouse: {
        select: {
          id: true,
          name: true
        }
      }
    }
  }
}

async function findAllStorageObjectTypes(
  userFromToken: User,
  pagination: { page: number; pageSize: number },
  flag?: string,
  palletId?: string,
  storageObjectCode?: string
) {
  if (palletId) {
    const pallet = await prismaClient.pallet.findUnique({ where: { id: palletId } })
    if (!pallet) {
      throw { statusCode: 400, message: 'Pallet with this id does not exist' }
    }
  }
  let whereFilter = {}
  if (Role.ADMIN === userFromToken.role) {
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      storageObject: {
        some: {
          department: {
            clientCompany: {
              coworker: { some: { id: { equals: userFromToken.id } } }
            }
          }
        }
      }
    }
  }
  const user = await prismaClient.user.findUnique({
    where: { id: userFromToken.id },
    select: {
      department: {
        select: {
          id: true
        }
      }
    }
  })
  if (Role.CLIENT === userFromToken.role) {
      const departments = user?.department.map((it) => it.id)
      whereFilter = {
        storageObject: {
          some: {
            OR: [
              { departmentId: { in: departments } },
              { society: null }
            ]
          }
        }
      }
    }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const filterPalletQuery = palletId ? { storageObject: { some: { palletId } } } : {}
  const flagQuery = flag ? { storageObject: { some: { flag: flag === 'true' } } } : {}
  const storageObjectTypes = await prismaClient.storageObjectType.findMany({
    skip,
    take,
    where: { ...whereFilter, ...filterPalletQuery, ...flagQuery },
    include: includes
  })
  const totalCount = await prismaClient.storageObjectType.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const objectsWithFiles = await Promise.all(
    storageObjectTypes.map(async (el) => {
      if (Role.CLIENT === userFromToken.role) {
        el.storageObject = el.storageObject.filter((it) =>
          user?.department.map((it) => it.id).includes(it.department.id)
        )
        el.clientStorageObject = el.clientStorageObject.filter((it) =>
          user?.department.map((it) => it.id).includes(it.department.id)
        )
      }
      if (storageObjectCode) {
        el.storageObject = el.storageObject.filter((it) => it?.pallet?.code === storageObjectCode)
      }
      const storageObjectsWithFiles = await Promise.all(
        (el.storageObject || []).map(async (it) => {
          return {
            ...it,
            file: [(await getBase64FilesInStorageForEntity('storageObject', it.id))[0]] || []
          }
        })
      )
      const clientStorageObjectsWithFiles = await Promise.all(
        (el.clientStorageObject || []).map(async (it) => {
          return {
            ...it,
            file: [(await getBase64FilesInStorageForEntity('storageObject', it.id))[0]] || []
          }
        })
      )
      return {
        storageObjects: storageObjectsWithFiles,
        clientStorageObjects: clientStorageObjectsWithFiles
      }
    })
  )

  const storageObjectTypesToReturn = await Promise.all(
    storageObjectTypes.map(async (so, ind) => ({
      ...so,
      storageObject: objectsWithFiles[ind].storageObjects,
      clientStorageObject: objectsWithFiles[ind].clientStorageObjects,
      file: (await getBase64FilesInStorageForEntity('storageObjectType', so.id)) || []
    }))
  )

  return { totalPages, currentPage: pagination.page, data: storageObjectTypesToReturn }
}

async function findStorageObjectTypeById(id: string, userFromToken: User) {
  let storageObjectType
  if (Role.ADMIN === userFromToken.role) {
    storageObjectType = await prismaClient.storageObjectType.findUnique({ where: { id }, include: includes })
  }
  if (Role.COWORKER === userFromToken.role) {
    storageObjectType = await prismaClient.storageObjectType.findUnique({
      where: {
        id,
        storageObject: {
          some: {
            department: {
              clientCompany: { coworker: { some: { id: { equals: userFromToken.id } } } }
            }
          }
        }
      },
      include: includes
    })
  }
  const user = await prismaClient.user.findUnique({
    where: { id: userFromToken.id },
    select: {
      department: {
        select: {
          id: true
        }
      }
    }
  })
  if (Role.CLIENT === userFromToken.role) {
    const departments = user?.department.map((it) => it.id)

    storageObjectType = await prismaClient.storageObjectType.findUnique({
      where: {
        id,
        storageObject: {
          some: {
            departmentId: { in: departments }
          }
        }
      },
      include: includes
    })
  }
  if (!storageObjectType) {
    return null
  }

  if (Role.CLIENT === userFromToken.role) {
    storageObjectType.storageObject = storageObjectType.storageObject.filter((it) =>
      user?.department.map((it) => it.id).includes(it.department.id)
    )
  }

  const { storageObject, clientStorageObject, ...rest } = storageObjectType

  const newStorageObject = await Promise.all(
    storageObject.map(async (so) => ({
      ...so,
      file: (await getBase64FilesInStorageForEntity('storageObject', so.id)) || []
    }))
  )
  const newClientStorageObjects = await Promise.all(
    clientStorageObject.map(async (so) => ({
      ...so,
      file: (await getBase64FilesInStorageForEntity('storageObject', so.id)) || []
    }))
  )

  return {
    ...rest,
    storageObject: newStorageObject,
    clientStorageObject: newClientStorageObjects,
    file: (await getBase64FilesInStorageForEntity('storageObjectType', id)) || []
  }
}

async function deleteStorageObjectTypeById(id: string) {
  const objectsWithType = await prismaClient.storageObject.count({ where: { storageObjectTypeId: id } })
  if (objectsWithType) {
    throw {
      statusCode: 400,
      message: 'Can not delete Storage Object Type as there are Storage Objects assigned to this type!'
    }
  }
  
  const clientObjectsWithType = await prismaClient.clientStorageObject.count({ where: { storageObjectTypeId: id } })
  if (clientObjectsWithType) {
    throw {
      statusCode: 400,
      message: 'Can not delete Storage Object Type as there are Client Storage Objects assigned to this type!'
    }
  }

  return prismaClient.$transaction(async () => {
    // Delete files associated with this storage object type
    const filesToDelete = await prismaClient.file.findMany({ where: { storageObjectTypeId: id } })
    for (const file of filesToDelete) {
      try {
        await fs.unlink(file.path)
      } catch (error: any) {
        // If file doesn't exist (ENOENT), just log it and continue
        if (error.code === 'ENOENT') {
          console.warn(`File not found, skipping deletion: ${file.path}`)
        } else {
          console.error(`Error deleting file ${file.path}:`, error)
        }
      }
    }
    
    // Delete file records from database
    await prismaClient.file.deleteMany({ where: { storageObjectTypeId: id } })
    
    await deleteFilesInStorageForEntity('storageObjectType', id)
    
    try {
      // Temporarily disable the versioning trigger to prevent history constraint issues
      await prismaClient.$executeRaw`ALTER TABLE "StorageObjectType" DISABLE TRIGGER versioning_trigger`
      
      // Delete any existing history records for this id to avoid conflicts
      await prismaClient.$executeRaw`DELETE FROM "StorageObjectTypeHistory" WHERE id = ${id}`
      
      // Perform the deletion
      const result = await prismaClient.storageObjectType.delete({ where: { id } })
      
      // Re-enable the versioning trigger
      await prismaClient.$executeRaw`ALTER TABLE "StorageObjectType" ENABLE TRIGGER versioning_trigger`
      
      return result
    } catch (error: any) {
      // Make sure to re-enable the trigger even if deletion fails
      try {
        await prismaClient.$executeRaw`ALTER TABLE "StorageObjectType" ENABLE TRIGGER versioning_trigger`
      } catch (triggerError) {
        console.error('Failed to re-enable trigger:', triggerError)
      }
      
      console.error('Error deleting StorageObjectType:', error)
      throw { statusCode: 400, message: 'Could not delete Storage Object Type due to history constraint' }
    }
  })
}

async function modifyStorageObjectType(
  id: string,
  modifiedStorageObjectType: {
    name?: string
    eanCode?: string
    description?: string
    dimensions?: string
    quantityType?: QuantityType
    fileIds?: string[]
  }
) {
  if (modifiedStorageObjectType.dimensions) {
    validateDimensions(modifiedStorageObjectType.dimensions)
  }
  return prismaClient.$transaction(async () => {
    try {
      let fileQuery = {}
      if (modifiedStorageObjectType.fileIds) {
        fileQuery = {
          file: {
            set: [],
            connect: modifiedStorageObjectType.fileIds.map((fileId) => ({ id: fileId }))
          }
        }
        const storageObjectTypeFiles = await prismaClient.file.findMany({ where: { storageObjectTypeId: id } })
        const filesToDelete = storageObjectTypeFiles.filter(
          (file) => !modifiedStorageObjectType.fileIds?.includes(file.id)
        )
        if (filesToDelete.length > 0) {
          // Delete files individually to handle missing files gracefully
          for (const file of filesToDelete) {
            try {
              await fs.unlink(file.path)
            } catch (error: any) {
              // If file doesn't exist (ENOENT), just log it and continue
              if (error.code === 'ENOENT') {
                console.warn(`File not found, skipping deletion: ${file.path}`)
              } else {
                console.error(`Error deleting file ${file.path}:`, error)
              }
            }
          }
          await prismaClient.file.deleteMany({ where: { id: { in: filesToDelete.map((f) => f.id) } } })
        }
      }
      removeUndefined(modifiedStorageObjectType)
      delete modifiedStorageObjectType.fileIds
      if (modifiedStorageObjectType.eanCode) {
        return await prismaClient.storageObjectType.update({
          where: { id },
          data: { ...modifiedStorageObjectType, ...fileQuery },
          include: { storageObject: true }
        })
      } else {
        // @ts-expect-error-error
        return generateEanCodeAndSave(13, { ...modifiedStorageObjectType, ...fileQuery }, 'eanCode', (object) => {
          const res = prismaClient.storageObjectType.update({
            where: { id },
            data: { ...object },
            include: { storageObject: true }
          })
          return res
        })
      }
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Could not modify Storage Object Type' }
    }
  })
}

async function createStorageObjectType(storageObjectType: {
  name: string
  eanCode?: string
  description?: string
  dimensions: string
  quantityType: QuantityType
}) {
  if (!storageObjectType.name) {
    throw { statusCode: 400, message: 'Please, provide a name!' }
  }
  if (
    ![QuantityType.MULTIPLE, QuantityType.SINGLE].includes(QuantityType[storageObjectType.quantityType as QuantityType])
  ) {
    throw { statusCode: 400, message: 'Wrong quantity type' }
  }
  validateDimensions(storageObjectType.dimensions)

  if (storageObjectType.eanCode) {
    try {
      const res = prismaClient.storageObjectType.create({
        data: {
          description: storageObjectType.description,
          dimensions: storageObjectType.dimensions,
          eanCode: storageObjectType.eanCode,
          quantityType: storageObjectType.quantityType,
          name: storageObjectType.name
        }
      })
      return res
    } catch (error) {
      console.log(error, 'error')
      // @ts-expect-error-err
      if (error.code == 'P2002') {
        throw { statusCode: 400, message: 'Object type with this ID already exists' }
      }
    }
  } else {
    // @ts-expect-error-error
    return generateEanCodeAndSave(13, storageObjectType, 'eanCode', (object) => {
      const res = prismaClient.storageObjectType.create({
        data: {
          description: object.description,
          dimensions: object.dimensions,
          eanCode: object.eanCode,
          quantityType: object.quantityType,
          name: object.name
        }
      })
      return res
    })
  }
}

export {
  createStorageObjectType,
  deleteStorageObjectTypeById,
  findAllStorageObjectTypes,
  findStorageObjectTypeById,
  modifyStorageObjectType
}
