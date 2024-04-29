import { validateLocationDetails } from './location.utils'
import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import { SPECIAL_LOCATION_COORDINATES } from '@/utils'

async function findLocationById(id: string, userFromToken: User) {
  if (Role.ADMIN === userFromToken.role) {
    return prismaClient.location.findFirst({ where: { id } })
  }
  if (Role.COWORKER === userFromToken.role) {
    return prismaClient.location.findUnique({
      where: {
        id,
        pallet: {
          some: {
            storageObject: {
              some: {
                department: {
                  clientCompany: {
                    coworker: {
                      some: {
                        id: userFromToken.id
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })
  }
  if (Role.CLIENT === userFromToken.role) {
    return prismaClient.location.findUnique({
      where: {
        id,
        pallet: {
          some: {
            storageObject: {
              some: {
                department: {
                  clients: {
                    some: {
                      id: userFromToken.id
                    }
                  }
                }
              }
            }
          }
        }
      }
    })
  }
}

async function findAllLocations(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  locationDetails: { warehouseId: string; available: boolean }
) {
  let whereFilter = {}
  const onlyAvailableLocations = locationDetails.available ? { pallet: { none: {} } } : {}
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { warehouseId: locationDetails.warehouseId, ...onlyAvailableLocations }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      warehouseId: locationDetails.warehouseId,
      pallet: {
        some: {
          storageObject: {
            some: {
              department: {
                clientCompany: {
                  coworker: {
                    some: {
                      id: userFromToken.id
                    }
                  }
                }
              }
            }
          }
        }
      },
      ...onlyAvailableLocations
    }
  }
  if (Role.CLIENT === userFromToken.role) {
    const clientDepartments = await prismaClient.department.findMany({
      where: { clients: { some: { id: { equals: userFromToken.id } } } }
    })
    whereFilter = {
      warehouseId: locationDetails.warehouseId,
      pallet: {
        some: {
          storageObject: {
            some: {
              departmentId: { in: clientDepartments.map((c) => c.id) }
            }
          }
        }
      },
      ...onlyAvailableLocations
    }
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const locations = await prismaClient.location.findMany({ skip, take, where: whereFilter })
  const totalCount = await prismaClient.location.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: locations }
}

async function createLocation(locationDetails: { coordinates: string; warehouseId: string; note: string }) {
  await validateLocationDetails(locationDetails, 'create')
  return prismaClient.location.create({ data: locationDetails })
}

async function deleteLocation(id: string) {
  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw new Error('Location not found.')
  }
  const storageObjectsCount = await prismaClient.storageObject.count({ where: { pallet: { locationId: location.id } } })
  if (storageObjectsCount) {
    throw new Error(
      'Cannot delete the location. It is occupied by a pallet with objects. Please first delete the objects in the pallet then the location.'
    )
  }
  if (location.coordinates === SPECIAL_LOCATION_COORDINATES) {
    throw new Error('Can not delete this location!')
  }
  try {
    await prismaClient.location.delete({
      where: {
        id: location.id
      }
    })
  } catch (error) {
    console.error(error)
    throw new Error('Could not delete this location!')
  }
}

async function modifyLocation(id: string, locationDetails: { coordinates: string; note: string }) {
  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw new Error('Location not found.')
  }
  await validateLocationDetails({ coordinates: locationDetails.coordinates, warehouseId: location.warehouseId }, 'update')
  return prismaClient.location.update({ where: { id }, data: locationDetails })
}

export { findLocationById, createLocation, deleteLocation, findAllLocations, modifyLocation }
