import { getSpecialValueCoordinates, SOMEWHERE_SPECIAL_SYMBOL, validateLocationDetails } from './location.utils'
import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import { deleteFilesInStorageForEntity, getBase64FilesInStorageForEntity, SPECIAL_LOCATION_COORDINATES } from '@/utils'
import fs from 'fs/promises'

//TODO: Add files, max 2 files, img or pdf. no other types
// type has 4, object has 2
// form data for files
// when no data is send, you just add
// pallet, location, object, type

async function findLocationById(id: string, userFromToken: User) {
  let location
  if (Role.ADMIN === userFromToken.role) {
    location = await prismaClient.location.findFirst({ where: { id } })
  }
  if (Role.COWORKER === userFromToken.role) {
    location = await prismaClient.location.findUnique({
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
    location = await prismaClient.location.findUnique({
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
  if (!location) {
    return null
  }
  return { ...location, file: (await getBase64FilesInStorageForEntity('location', id)) || [] }
}

async function findAllLocations(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  locationDetails: { warehouseId: string; available: boolean; showJollyLocations?: string }
) {
  let whereFilter = {}
  const onlyAvailableLocations = locationDetails.available
    ? {
        OR: [{ coordinates: SPECIAL_LOCATION_COORDINATES }, { pallet: { none: {} } }]
      }
    : {}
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
  const showJollyLocationsQuery =
    locationDetails?.showJollyLocations !== 'true'
      ? { coordinates: { not: { contains: SOMEWHERE_SPECIAL_SYMBOL.repeat(3) } } }
      : {}
  const locations = await prismaClient.location.findMany({
    skip,
    take,
    where: { ...whereFilter, ...showJollyLocationsQuery }
  })
  const totalCount = await prismaClient.location.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const locationsWithImages = await Promise.all(
    locations.map(async (so) => {
      try {
        const file = (await getBase64FilesInStorageForEntity('location', so.id)) || []
        return { ...so, file }
      } catch (error) {
        console.error(`Error fetching file for pallet ${so.id}:`, error)
        return { ...so, file: [] }
      }
    })
  )
  return { totalPages, currentPage: pagination.page, data: locationsWithImages }
}

async function createLocation(locationDetails: { coordinates: string; warehouseId: string; note: string }) {
  await validateLocationDetails(locationDetails)
  const specialCoordinates = await getSpecialValueCoordinates(locationDetails.coordinates, locationDetails.warehouseId)
  return prismaClient.$transaction(async () => {
    if (specialCoordinates.length > 0) {
      await prismaClient.location.createMany({
        data: specialCoordinates.map((c) => ({
          warehouseId: locationDetails.warehouseId,
          coordinates: c
        }))
      })
    }
    return prismaClient.location.create({ data: locationDetails })
  })
}

async function deleteLocation(id: string) {
  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw { statusCode: 404, message: 'Location not found.' }
  }
  const storageObjectsCount = await prismaClient.storageObject.count({ where: { pallet: { locationId: location.id } } })
  if (storageObjectsCount) {
    throw {
      statusCode: 400,
      message:
        'Cannot delete the location. It is occupied by a pallet with objects. Please first delete the objects in the pallet then the location.'
    }
  }
  if (location.coordinates === SPECIAL_LOCATION_COORDINATES) {
    throw { statusCode: 400, message: 'Can not delete this location!' }
  }
  await prismaClient.$transaction(async () => {
    await deleteFilesInStorageForEntity('location', id)
    try {
      await prismaClient.location.delete({
        where: {
          id: location.id
        }
      })
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Could not delete this location!' }
    }
  })
}

async function modifyLocation(
  id: string,
  locationDetails: {
    coordinates?: string
    note?: string
    fileIds?: string[]
  }
) {
  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw { statusCode: 400, message: 'Location not found.' }
  }

  if (location.coordinates === SPECIAL_LOCATION_COORDINATES) {
    throw { statusCode: 400, message: 'Can not modify this location!' }
  }

  if (locationDetails.coordinates) {
    await validateLocationDetails({
      existingLocationId: id,
      coordinates: locationDetails.coordinates,
      warehouseId: location.warehouseId
    })
  }
  return prismaClient.$transaction(async () => {
    let fileQuery = {}
    if (locationDetails.fileIds) {
      fileQuery = {
        file: {
          set: [],
          connect: locationDetails.fileIds.map((fileId) => ({ id: fileId }))
        }
      }
      const locationFiles = await prismaClient.file.findMany({ where: { locationId: id } })
      const filesToDelete = locationFiles.filter((file) => !locationDetails.fileIds?.includes(file.id))
      if (filesToDelete.length > 0) {
        try {
          await Promise.all(filesToDelete.map((file) => fs.unlink(file.path)))
          await prismaClient.file.deleteMany({ where: { id: { in: filesToDelete.map((f) => f.id) } } })
        } catch (error) {
          return
        }
      }
    }

    if (locationDetails.fileIds) {
      delete locationDetails.fileIds
    }

    return prismaClient.location.update({
      where: { id },
      data: {
        ...locationDetails,
        ...fileQuery
      }
    })
  })
}

export { findLocationById, createLocation, deleteLocation, findAllLocations, modifyLocation }
