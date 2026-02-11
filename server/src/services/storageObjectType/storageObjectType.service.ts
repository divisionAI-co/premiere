import {
  deleteFilesInStorageForEntity,
  getBase64FilesInStorageForEntity,
  removeUndefined,
  validateDimensions
} from '@/utils'
import { QuantityType, Role, User } from '@prisma/client'
import { generateEanCodeAndSave } from '@services/storageObjectType/storageObjectType.utils'
import { filenameSplitter } from '@services/upload/upload.service'
import fs from 'fs/promises'
import path from 'path'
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

  // Step 1: Determine filtering scope based on user role
  let whereFilter: Record<string, unknown> = {}
  let departmentIds: string[] = []
  let coworkerCompanyIds: string[] = []

  if (Role.COWORKER === userFromToken.role) {
    // For coworkers: restrict to types that have objects in companies they belong to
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

    // Fetch coworker's company IDs once for filtering child objects
    const coworkerCompanies = await prismaClient.clientCompany.findMany({
      where: {
        coworker: {
          some: { id: userFromToken.id }
        }
      },
      select: { id: true }
    })
    coworkerCompanyIds = coworkerCompanies.map((c) => c.id)
  }

  if (Role.CLIENT === userFromToken.role) {
    const user = await prismaClient.user.findUnique({
      where: { id: userFromToken.id },
      select: {
        department: {
          select: { id: true }
        }
      }
    })
    departmentIds = user?.department.map((it) => it.id) ?? []

    whereFilter = {
      storageObject: {
        some: {
          OR: [
            { departmentId: { in: departmentIds } }
            
          ]
        }
      }
    }
  }

  // Step 2: Build pagination and combined where clause
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const filterPalletQuery = palletId ? { storageObject: { some: { palletId } } } : {}
  const flagQuery = flag ? { storageObject: { some: { flag: flag === 'true' } } } : {}
  const combinedWhere = { ...whereFilter, ...filterPalletQuery, ...flagQuery }

  // Step 3: Fetch storage object types and count (using same where clause)
  const storageObjectTypes = await prismaClient.storageObjectType.findMany({
    skip,
    take,
    where: combinedWhere,
    include: includes
  })
  const totalCount = await prismaClient.storageObjectType.count({ where: combinedWhere })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const isClient = Role.CLIENT === userFromToken.role
  const isCoworker = Role.COWORKER === userFromToken.role

  // Step 4: Filter child objects based on user role and collect IDs for batch file fetching
  const allStorageObjectIds: string[] = []
  const allClientStorageObjectIds: string[] = []
  const allTypeIds = storageObjectTypes.map((t) => t.id)

  storageObjectTypes.forEach((el) => {
    // Apply role-based filtering to child arrays
    if (isClient) {
      el.storageObject = el.storageObject.filter((it) => departmentIds.includes(it.department.id))
      el.clientStorageObject = el.clientStorageObject.filter((it) => departmentIds.includes(it.department.id))
    }

    if (isCoworker && coworkerCompanyIds.length) {
      el.storageObject = el.storageObject.filter((it) =>
        coworkerCompanyIds.includes(it.department.clientCompany.id)
      )
      el.clientStorageObject = el.clientStorageObject.filter((it) =>
        coworkerCompanyIds.includes(it.department.clientCompany.id)
      )
    }

    if (storageObjectCode) {
      el.storageObject = el.storageObject.filter((it) => it?.pallet?.code === storageObjectCode)
    }

    // Collect IDs for batch file fetching
    el.storageObject.forEach((obj) => allStorageObjectIds.push(obj.id))
    el.clientStorageObject.forEach((obj) => allClientStorageObjectIds.push(obj.id))
  })

  // Step 5: Batch fetch all files for storage objects (reduce N+1)
  const allObjectIds = [...allStorageObjectIds, ...allClientStorageObjectIds]
  const objectFilesMap = new Map<string, any[]>()
  
  if (allObjectIds.length > 0) {
    const objectFiles = await prismaClient.file.findMany({
      where: {
        storageObjectId: { in: allObjectIds }
      }
    })
    
    // Group files by their parent storage object ID
    objectFiles.forEach((file) => {
      if (file.storageObjectId) {
        if (!objectFilesMap.has(file.storageObjectId)) {
          objectFilesMap.set(file.storageObjectId, [])
        }
        // Process file path directly (matching getBase64FilesInStorageForEntity logic)
        const fileName = path.basename(file.path).split(filenameSplitter).pop() || path.basename(file.path)
        
        objectFilesMap.get(file.storageObjectId)!.push({
          id: file.id,
          name: fileName,
          path: file.path.split('/uploads/')[1] || file.path
        })
      }
    })
  }

  // Step 6: Batch fetch all files for storage object types (reduce N+1)
  const typeFilesMap = new Map<string, any[]>()
  
  if (allTypeIds.length > 0) {
    const typeFiles = await prismaClient.file.findMany({
      where: {
        storageObjectTypeId: { in: allTypeIds }
      }
    })
    
    // Group files by their parent storage object type ID
    typeFiles.forEach((file) => {
      if (file.storageObjectTypeId) {
        if (!typeFilesMap.has(file.storageObjectTypeId)) {
          typeFilesMap.set(file.storageObjectTypeId, [])
        }
        // Process file path directly (matching getBase64FilesInStorageForEntity logic)
        const fileName = path.basename(file.path).split(filenameSplitter).pop() || path.basename(file.path)
        
        typeFilesMap.get(file.storageObjectTypeId)!.push({
          id: file.id,
          name: fileName,
          path: file.path.split('/uploads/')[1] || file.path
        })
      }
    })
  }

  // Step 7: Map files to objects
  const storageObjectTypesToReturn = storageObjectTypes.map((so) => {
    const storageObjectsWithFiles = so.storageObject.map((it) => {
      const files = objectFilesMap.get(it.id) ?? []
      return {
        ...it,
        file: files.length ? [files[0]] : []
      }
    })

    const clientStorageObjectsWithFiles = so.clientStorageObject.map((it) => {
      const files = objectFilesMap.get(it.id) ?? []
      return {
        ...it,
        file: files.length ? [files[0]] : []
      }
    })

    return {
      ...so,
      storageObject: storageObjectsWithFiles,
      clientStorageObject: clientStorageObjectsWithFiles,
      file: typeFilesMap.get(so.id) ?? []
    }
  })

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
