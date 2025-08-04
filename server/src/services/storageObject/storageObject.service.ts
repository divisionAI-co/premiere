import { deleteFilesInStorageForEntity, getBase64FilesInStorageForEntity, removeUndefined } from '@/utils'
import { Role, State, User } from '@prisma/client'
import fs from 'fs/promises'
import prismaClient from '../../../prisma/client'
import { isLastStorageObjectInPallet } from '../../utils/index'
import { deletePallet } from '../pallet/pallet.service'
import { generateEanCodeAndSave } from '../storageObjectType/storageObjectType.utils'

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
  let storageObject
  if (Role.ADMIN == userFromToken.role) {
    storageObject = await prismaClient.storageObject.findUnique({ where: { id } })
  }
  if (Role.COWORKER == userFromToken.role) {
    storageObject = await prismaClient.storageObject.findUnique({
      where: {
        id: id,
        department: {
          clientCompany: { coworker: { some: { id: { equals: userFromToken.id } } } }
        }
      }
    })
  }
  if (Role.CLIENT == userFromToken.role) {
    storageObject = await prismaClient.storageObject.findUnique({
      where: {
        id,
        department: {
          clients: { some: { id: { equals: userFromToken.id } } }
        }
      }
    })
  }
  if (!storageObject) {
    return null
  }
  return { ...storageObject, file: (await getBase64FilesInStorageForEntity('storageObject', storageObject.id)) || [] }
}

async function deleteStorageObjectById(id: string) {
  return prismaClient.$transaction(async () => {
    await deleteFilesInStorageForEntity('storageObject', id)

    const storageObject = await prismaClient.storageObject.findUnique({
      where: { id },
      select: { palletId: true }
    })

    if (!storageObject) {
      throw { statusCode: 404, message: 'Storage object not found!' }
    }

    const { palletId } = storageObject

    try {
      await prismaClient.storageObject.delete({ where: { id } })

      if (palletId) {
        await findPalletToDelete(palletId)
      }
    } catch (error: any) {
      console.error(error)
      throw { statusCode: error.statusCode || 400, message: error.message || 'Could not delete storage object' }
    }
  })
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
    departmentId?: string
    flag?: boolean
    fileIds?: string[]
    cdc?: string
    society?: string
    reserved?: string
    contactPerson?: string
    entryDate?: string
    lastMovementDate?: string
  }
) {
  removeUndefined(modifiedStorageObject)
  return prismaClient.$transaction(async () => {
    try {
      let fileQuery = {}
      if (modifiedStorageObject.fileIds) {
        const storageObjectFiles = await prismaClient.file.findMany({ where: { storageObjectId: id } })
        const filesToDelete = storageObjectFiles.filter((file) => !modifiedStorageObject.fileIds?.includes(file.id))
        if (filesToDelete.length > 0) {
          fileQuery = {
            files: {
              set: [],
              connect: modifiedStorageObject.fileIds?.map((fileId) => ({ id: fileId }))
            }
          }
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
      delete modifiedStorageObject.fileIds

      if (!modifiedStorageObject.name) {
        const storageObject = await prismaClient.storageObject.findUnique({ where: { id } })
        if (storageObject?.name) {
          modifiedStorageObject.name = storageObject.name
        }
      }

      // if (modifiedStorageObject.name) {
      //   return await prismaClient.storageObject.update({
      //     where: { id },
      //     data: { ...modifiedStorageObject, ...fileQuery }
      //   })
      // } else {
      //   // @ts-expect-error-error
      //   return generateEanCodeAndSave(5, { ...modifiedStorageObject, ...fileQuery }, 'name', async (object) => {
      //     return await prismaClient.storageObject.update({
      //       where: { id },
      //       data: { ...object }
      //     })
      //   })
      // }

      let updatedStorageObject
      if (modifiedStorageObject.name) {
        updatedStorageObject = await prismaClient.storageObject.update({
          where: { id },
          data: { ...modifiedStorageObject, ...fileQuery }
        })
      } else {
        updatedStorageObject = await generateEanCodeAndSave(
          5,
          { ...modifiedStorageObject, ...fileQuery },
          'name',
          async (object: any) => {
            return await prismaClient.storageObject.update({
              where: { id },
              data: { ...object }
            })
          }
        )
      }

      // Check if the quantity is reduced to zero or the object is effectively removed
      if (modifiedStorageObject.quantity === 0 || !updatedStorageObject) {
        // Check if the pallet is empty after the update
        const palletId = updatedStorageObject?.palletId
        if (palletId) {
          await findPalletToDelete(palletId)
        }
      }

      // Return the updated storage object if the pallet is not deleted
      return { message: 'Storage object modified successfully.', data: updatedStorageObject }
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Could not modify Storage Object' }
    }
  })
}

async function findPalletToDelete(palletId: string) {
  try {
    const pallet = await prismaClient.pallet.findUnique({
      where: { id: palletId },
      select: { code: true }
    })

    if (await isLastStorageObjectInPallet(palletId)) {
      await deletePallet(palletId)
      throw {
        statusCode: 200,
        message: {
          message: `L'ultimo oggetto è stato rimosso. Il bancale ${pallet?.code} è stato cancellato automaticamente`
        }
      }
    }
  } catch (error: any) {
    console.error(error)
    throw { statusCode: error.statusCode || 400, message: error.message || 'Could not delete pallet' }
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
  palletId?: string
  departmentId: string
  storageObjectTypeId: string
  cdc?: string
  society?: string
  reserved?: null | string
  contactPerson: string
  entryDate?: string
  lastMovementDate?: string
}) {
  const missingFields = []

  // Check each required field and add to missingFields if undefined or null
  if (!storageObject.quantity) {
    missingFields.push('pezzi')
  }
  if (!storageObject.state) {
    missingFields.push('stato')
  }
  if (!storageObject.departmentId) {
    missingFields.push('dipartimento')
  }
  if (!storageObject.storageObjectTypeId) {
    missingFields.push('storageObjectTypeId')
  }
  // if (!storageObject.contactPerson) {
  //   missingFields.push('contactPerson');
  // }
  if (missingFields.length > 0) {
    throw {
      statusCode: 400,
      message: `Mancano i campi obbligatori: ${missingFields.join(', ')}`
    }
  }

  // if (
  //   !storageObject.quantity ||
  //   !storageObject.state ||
  //   !storageObject.departmentId ||
  //   !storageObject.storageObjectTypeId
  //   // !storageObject.contactPerson
  // ) {
  //   throw { statusCode: 400, message: 'Manca un campo obbligatorio' }
  // }

  //Find if another object exists with the same name in the same storageTye  storageObjectTypeId
  const storageObjectWithSameName = await prismaClient.storageObject.findFirst({
    where: { name: storageObject.name, storageObjectTypeId: storageObject.storageObjectTypeId }
  })
  if (storageObjectWithSameName) {
    throw { statusCode: 400, message: 'Storage Object with this name already exists!' }
  }
  const clientStorageObjectWithSameName = await prismaClient.clientStorageObject.findFirst({
    where: { name: storageObject.name, storageObjectTypeId: storageObject.storageObjectTypeId }
  })
  if (clientStorageObjectWithSameName) {
    throw { statusCode: 400, message: 'Storage Object with this name already exists!' }
  }
  const department = await prismaClient.department.findUnique({ where: { id: storageObject.departmentId } })
  if (!department) {
    throw { statusCode: 404, message: 'Department with this id does not exists!' }
  }
  const storageObjectType = await prismaClient.storageObjectType.findUnique({
    where: { id: storageObject.storageObjectTypeId }
  })
  if (!storageObjectType) {
    throw { statusCode: 404, message: 'Storage ObjectType with this id does not exists!' }
  }
  if (storageObject.palletId) {
    const pallet = await prismaClient.pallet.findUnique({ where: { id: storageObject.palletId } })
    if (!pallet) {
      throw { statusCode: 404, message: 'Pallet with this id does not exists!' }
    }
    // if (
    //   pallet.isOccupiedBySingleObject &&
    //   (await prismaClient.storageObject.count({ where: { palletId: pallet.id } }))
    // ) {
    //   throw { statusCode: 400, message: 'This pallet can be used by only one storage object!' }
    // }
  }
  try {
    removeUndefined(storageObject)
    if (storageObject.name) {
      return await prismaClient.storageObject.create({
        data: {
          ...storageObject
        }
      })
    } else {
      // @ts-expect-error-error
      return generateEanCodeAndSave(5, storageObject, 'name', async (object) => {
        return await prismaClient.storageObject.create({ data: { ...object } })
      })
    }
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not create Storage Object' }
  }
}

export {
  createStorageObject,
  deleteStorageObjectById,
  findAllStorageObjects,
  findStorageObjectById,
  modifyStorageObject
}
