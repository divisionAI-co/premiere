import { QuantityType, Role, User } from '@prisma/client'
import prismaClient from '../../../prisma/client'
import { removeUndefined, validateDimensions } from '@/utils'
import { generateEanCode } from '@services/storageObjectType/storageObjectType.utils'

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
  }
}

async function findAllStorageObjectTypes(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  palletId?: string,
  flag?: string
) {
  if (palletId) {
    const pallet = await prismaClient.pallet.findUnique({ where: { id: palletId } })
    if (!pallet) {
      throw new Error('Pallet with this id does not exist')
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
  if (Role.CLIENT === userFromToken.role) {
    whereFilter = {
      storageObject: {
        some: {
          department: {
            clients: { some: { id: { equals: userFromToken.id } } }
          }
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
  return { totalPages, currentPage: pagination.page, data: storageObjectTypes }
}

async function findStorageObjectTypeById(id: string, userFromToken: User) {
  if (Role.ADMIN === userFromToken.role) {
    return prismaClient.storageObjectType.findUnique({ where: { id }, include: includes })
  }
  if (Role.COWORKER === userFromToken.role) {
    return prismaClient.storageObjectType.findUnique({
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
  if (Role.CLIENT === userFromToken.role) {
    return prismaClient.storageObjectType.findUnique({
      where: {
        id,
        storageObject: {
          some: {
            department: {
              clients: { some: { id: { equals: userFromToken.id } } }
            }
          }
        }
      },
      include: includes
    })
  }
}

async function deleteStorageObjectTypeById(id: string) {
  const objectsWithType = await prismaClient.storageObject.count({ where: { storageObjectTypeId: id } })
  if (objectsWithType) {
    throw new Error('Can not delete Storage Object Type as there are Storage Objects assigned to this type!')
  }
  try {
    return await prismaClient.storageObjectType.delete({ where: { id } })
  } catch (error) {
    console.error(error)
    throw new Error('Could not delete Storage Object Type')
  }
}

async function modifyStorageObjectType(
  id: string,
  modifiedStorageObjectType: {
    name?: string
    eanCode?: string
    description?: string
    dimensions?: string
    quantityType?: QuantityType
  }
) {
  if (modifiedStorageObjectType.dimensions) {
    validateDimensions(modifiedStorageObjectType.dimensions)
  }
  try {
    removeUndefined(modifiedStorageObjectType)
    return await prismaClient.storageObjectType.update({
      where: { id },
      data: { ...modifiedStorageObjectType },
      include: { storageObject: true }
    })
  } catch (error) {
    console.error(error)
    throw new Error('Could not modify Storage Object Type')
  }
}

async function createStorageObjectType(storageObjectType: {
  name: string
  eanCode?: string
  description?: string
  dimensions: string
  quantityType: QuantityType
}) {
  if (!storageObjectType.name) {
    throw new Error('Please, provide a name!')
  }
  if (
    ![QuantityType.MULTIPLE, QuantityType.SINGLE].includes(QuantityType[storageObjectType.quantityType as QuantityType])
  ) {
    throw new Error('Wrong quantity type')
  }
  if (!storageObjectType.eanCode) {
    storageObjectType.eanCode = generateEanCode()
  }
  validateDimensions(storageObjectType.dimensions)
  return prismaClient.storageObjectType.create({
    data: {
      description: storageObjectType.description,
      dimensions: storageObjectType.dimensions,
      eanCode: storageObjectType.eanCode,
      quantityType: storageObjectType.quantityType,
      name: storageObjectType.name
    }
  })
}

export {
  findAllStorageObjectTypes,
  findStorageObjectTypeById,
  deleteStorageObjectTypeById,
  modifyStorageObjectType,
  createStorageObjectType
}
