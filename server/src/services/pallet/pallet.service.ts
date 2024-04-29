import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import { removeUndefined, SPECIAL_LOCATION_COORDINATES, validateDimensions } from '@/utils'
import { generateEanCode } from '@services/storageObjectType/storageObjectType.utils'
import { categoriseByTypes } from '@services/pallet/pallet.utils'

const includes = {
  location: {
    select: {
      warehouse: { select: { name: true, id: true } },
      coordinates: true,
      note: true,
    },

  },
  // note: true,
  storageObject: { include: { storageObjectType: true } }
}

async function findPalletById(id: string, userFromToken: User) {
  let pallet
  if (Role.ADMIN === userFromToken.role) {
    pallet = await prismaClient.pallet.findUnique({ where: { id }, include: includes })
  }
  if (Role.COWORKER === userFromToken.role) {
    pallet = await prismaClient.pallet.findUnique({
      where: {
        id,
        storageObject: {
          some: {
            department: {
              clientCompany: {
                coworker: {
                  some: {
                    id: {
                      equals: userFromToken.id
                    }
                  }
                }
              }
            }
          }
        }
      },
      include: includes
    })
  }
  if (Role.CLIENT === userFromToken.role) {
    pallet = await prismaClient.pallet.findUnique({
      where: {
        id,
        storageObject: {
          some: {
            department: {
              clients: {
                some: {
                  id: {
                    equals: userFromToken.id
                  }
                }
              }
            }
          }
        }
      },
      include: includes
    })
  }
  if (!pallet) {
    return null
  }
  const { location, storageObject, ...others } = pallet
  return {
    ...others,
    warehouse: location.warehouse.name,
    storageObjectType: categoriseByTypes(storageObject)
  }
}

async function findAllPallets(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  warehouseId?: string
) {
  let whereFilter = {}
  const location = warehouseId ? { warehouseId } : { warehouse: { clientCompanyId: { equals: null } } }
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { location }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      location,
      storageObject: {
        some: {
          department: {
            clientCompany: {
              coworker: {
                some: { id: { equals: userFromToken.id } }
              }
            }
          }
        }
      }
    }
  }
  if (Role.CLIENT === userFromToken.role) {
    whereFilter = {
      location,
      storageObject: {
        some: {
          department: {
            clients: {
              some: {
                id: { equals: userFromToken.id }
              }
            }
          }
        }
      }
    }
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const pallets = await prismaClient.pallet.findMany({ skip, take, where: whereFilter, include: includes })
  const totalCount = await prismaClient.pallet.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return {
    totalPages,
    currentPage: pagination.page,
    data: pallets?.map(({ location, storageObject, ...others }) => ({
      ...others,
      ...location,
      warehouse: location.warehouse.name,
      warehouseDetails: location.warehouse,
      storageObjectType: categoriseByTypes(storageObject)
    }))
  }
}

async function createPallet(palletDetails: {
  locationId: string
  dimension: string
  isOccupiedBySingleObject?: boolean
  code?: string
  createdAt?: string
  note?: string
}) {
  const location = await prismaClient.location.findUnique({
    where: { id: palletDetails.locationId },
    include: { pallet: true }
  })
  if (!location) {
    throw new Error('Location not found!')
  }
  if (location && location.pallet.length && location.coordinates !== SPECIAL_LOCATION_COORDINATES) {
    throw new Error('Location coordinates are already used in this warehouse')
  }
  if (isNaN(Number(palletDetails.dimension))) throw new Error('Invalid dimension')
  // validateDimensions(palletDetails.dimension)
  if (!palletDetails.code) {
    palletDetails.code = generateEanCode()
  }
  if (palletDetails.createdAt) {
    if (isNaN(new Date(palletDetails.createdAt).getTime())) {
      throw new Error('Invalid date format')
    }
    //TODO: 2/2/2020 is saved as 01/02/2020 23:00:00. Fix it
    palletDetails.createdAt = new Date(palletDetails.createdAt).toISOString()
  }
  removeUndefined(palletDetails)
  return prismaClient.pallet.create({ data: { ...palletDetails } })
}

async function deletePallet(palletId: string) {
  const pallet = await prismaClient.pallet.findFirst({
    where: {
      id: palletId
    }
  })
  if (!pallet) {
    throw new Error('Pallet not found.')
  }
  const objectCount = await prismaClient.storageObject.count({
    where: {
      palletId: pallet.id
    }
  })
  if (objectCount) {
    throw new Error(
      'Cannot delete the pallet. It is occupied by storage objects. Please first delete the storage objects then the pallet.'
    )
  }
  if (pallet.code === SPECIAL_LOCATION_COORDINATES) {
    throw new Error('Can not delete this pallet!')
  }
  try {
    await prismaClient.pallet.delete({
      where: {
        id: pallet.id
      }
    })
  } catch (error) {
    console.error(error)
    throw new Error('Can not delete this pallet!')
  }
}

async function modifyPallet(
  id: string,
  modifiedPallet: {
    locationId?: string | { set: string }
    dimension?: string
    isOccupiedBySingleObject?: boolean
    code?: string
    createdAt?: string
    note?: string
  }
) {
  if (modifiedPallet.dimension) {
    validateDimensions(modifiedPallet.dimension)
  }
  if (modifiedPallet.locationId) {
    const location = await prismaClient.location.findUnique({
      where: { id: modifiedPallet.locationId as string },
      include: { pallet: true }
    })
    if (location && location.pallet.length && location.coordinates !== SPECIAL_LOCATION_COORDINATES) {
      throw new Error('Location coordinates are already used in this warehouse')
    }
    modifiedPallet.locationId = { set: modifiedPallet.locationId } as { set: string }
  }
  if (!modifiedPallet.code) {
    modifiedPallet.code = generateEanCode()
  }
  if (modifiedPallet.createdAt && isNaN(new Date(modifiedPallet.createdAt).getTime())) {
    throw new Error('Invalid date format')
  }
  removeUndefined(modifiedPallet)
  try {
    return await prismaClient.pallet.update({
      where: { id },
      data: modifiedPallet
    })
  } catch (error) {
    console.error(error)
    throw new Error('Could not modify pallet')
  }
}

export { findPalletById, createPallet, deletePallet, findAllPallets, modifyPallet }
