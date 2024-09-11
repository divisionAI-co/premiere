import {
  DOUBLE_SPECIAL_SYMBOL,
  QUADRUPLE_SPECIAL_SYMBOL,
  TRIPLE_SPECIAL_SYMBOL,
  getSpecialValueCoordinates,
  validateLocationDetails
} from './location.utils'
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
      ? {
          AND: [
            { coordinates: { not: { contains: `-${QUADRUPLE_SPECIAL_SYMBOL}-` } } },
            { coordinates: { not: { endsWith: `-${TRIPLE_SPECIAL_SYMBOL}` } } }
          ]
        }
      : {}
    const locations = await prismaClient.location.findMany({
    skip,
    // take,
    where: { ...whereFilter, ...showJollyLocationsQuery },
    include: {
    pallet: {
      select: {
        id: true,
        code: true,
        dimension: true,
        department: {
          select: {
            name: true,
          },
        },
        company: {
          select: {
            name: true,
          }
        }
      },
    },
  },
});
  const totalCount = await prismaClient.location.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const locationsWithImages = await Promise.all(
    locations.map(async (location) => {
      try {
        const file = (await getBase64FilesInStorageForEntity('location', location.id)) || [];
        return { ...location, file };
      } catch (error) {
        console.error(`Error fetching file for location ${location.id}:`, error);
        return { ...location, file: [] };
      }
    })
  );
  
  const sortedLocationsWithImages = locationsWithImages.sort((a, b) =>
    a.coordinates.localeCompare(b.coordinates)
  );
  
  return { totalPages, currentPage: pagination.page, data: sortedLocationsWithImages };
}

async function findAllFreeLocations(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  locationDetails: { warehouseId: string; available: boolean; mqEffective: string; showJollyLocations?: string, free: string }
) {
  if(!locationDetails.mqEffective) {
    throw { statusCode: 400, message: 'Please provide value mq effective' } 
  }
  if(!locationDetails.warehouseId) {
    throw { statusCode: 400, message: 'Missing warehouse' } 
  }

  let whereFilter = {}
  let mqEffective = Number(locationDetails.mqEffective);
  
  if (mqEffective === 1 || mqEffective === 2 || mqEffective === 3) {
    if (Role.ADMIN === userFromToken.role) {
      whereFilter = {
        AND: [
          {warehouseId: locationDetails.warehouseId,},
          {OR: [{count: mqEffective}, {count: 4}]},
        ]
      };
    }
  } else {
    if (Role.ADMIN === userFromToken.role) {
      whereFilter = {
        warehouseId: locationDetails.warehouseId,
        count: 4,
      };
    }
  }

  if(locationDetails.free === "true" ?? true) {
    whereFilter = {...whereFilter, free: true}
  }

  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
    const locations = await prismaClient.locationNeighbours.findMany({
    skip,
    // take,
    where: whereFilter
});
  const totalCount = await prismaClient.locationNeighbours.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  
  return { totalPages, currentPage: pagination.page, data: locations };
}

async function createLocation(locationDetails: {
  coordinates: string
  warehouseId: string
  note: string
  type: string
  mqEffective: string
  mqBillable: string
  prefferedClient: string
  clientToInvoice: string
  cdc: string
  monthlyCost: string
  rightNeighbour: string
  leftNeighbour: string
  isLocationFull: boolean
}) {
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
  const [first, second, third] = location.coordinates.split('-')

  if (
    first.includes(DOUBLE_SPECIAL_SYMBOL) ||
    second.includes(QUADRUPLE_SPECIAL_SYMBOL) ||
    third.includes(TRIPLE_SPECIAL_SYMBOL)
  ) {
    throw { statusCode: 400, message: 'Can not delete this location!' }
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
  }
  await prismaClient.$transaction(async () => {
    await deleteFilesInStorageForEntity('location', id)
    try {
      await prismaClient.location.delete({
        where: {
          id: location.id
        }
      })
      const secondLevelsiblingLocations = await prismaClient.location.findMany({
        where: {
          id: { not: location.id },
          warehouseId: location.warehouseId,
          NOT: {
            coordinates: {
              startsWith: `${first}-${second}-${TRIPLE_SPECIAL_SYMBOL}`,
              mode: 'insensitive'
            }
          },
          coordinates: {
            startsWith: `${first}-${second}-`,
            mode: 'insensitive'
          }
        }
      })
      const secondLevelParent = await prismaClient.location.findFirst({
        where: {
          coordinates: `${first}-${second}-${TRIPLE_SPECIAL_SYMBOL}`,
          warehouseId: location.warehouseId
        }
      })

      let storageObjectsCount = await prismaClient.storageObject.count({
        where: { pallet: { locationId: secondLevelParent?.id } }
      })

      if (secondLevelParent && secondLevelsiblingLocations.length === 0 && storageObjectsCount === 0) {
        await prismaClient.location.delete({
          where: {
            id: secondLevelParent.id
          }
        })
      }

      const firstLevelsiblingLocations = await prismaClient.location.findMany({
        where: {
          id: { not: location.id },
          warehouseId: location.warehouseId,
          NOT: {
            coordinates: {
              startsWith: `${first}-${TRIPLE_SPECIAL_SYMBOL}-${TRIPLE_SPECIAL_SYMBOL}`,
              mode: 'insensitive'
            }
          },
          coordinates: {
            startsWith: `${first}-`,
            mode: 'insensitive'
          }
        }
      })

      const firstLevelParent = await prismaClient.location.findFirst({
        where: {
          coordinates: `${first}-${TRIPLE_SPECIAL_SYMBOL}-${TRIPLE_SPECIAL_SYMBOL}`,
          warehouseId: location.warehouseId
        }
      })

      storageObjectsCount = await prismaClient.storageObject.count({
        where: { pallet: { locationId: firstLevelParent?.id } }
      })

      if (firstLevelParent && firstLevelsiblingLocations.length === 0 && storageObjectsCount === 0) {
        await prismaClient.location.delete({ where: { id: firstLevelParent.id } })
      }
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
    type: string
    mqEffective: string
    mqBillable: string | null
    prefferedClient: string | null
    clientToInvoice: string | null
    cdc: string | null
    monthlyCost: string | null
    rightNeighbour: string | null
    leftNeighbour: string | null
    isLocationFull: boolean
  }
) {
  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw { statusCode: 400, message: 'Location not found.' }
  }

  const palletCount = await prismaClient.pallet.count({
    where: {locationId: id},
  });

  if (palletCount > 0) {
    throw {
      statusCode: 400,
      message: 'Non puoi cambiare questa posizione perché contiene un bancale',
    }
  }

  const [firstOld, secondOld, thirdOld] = location.coordinates.split('-')

  return prismaClient.$transaction(async () => {
    if (locationDetails.coordinates) {
      const [first, second, third] = locationDetails?.coordinates.split('-')

      if (
        first.includes(DOUBLE_SPECIAL_SYMBOL) ||
        second.includes(QUADRUPLE_SPECIAL_SYMBOL) ||
        third.includes(TRIPLE_SPECIAL_SYMBOL)
      ) {
        throw { statusCode: 400, message: 'Can not modify this location!' }
      }

      //If parent have changed
      if (firstOld !== first) {
        const locationCount = await prismaClient.location.count({
          where: {
            warehouseId: location.warehouseId,
            coordinates: `${first}-${QUADRUPLE_SPECIAL_SYMBOL}-${TRIPLE_SPECIAL_SYMBOL}`
          }
        })

        if (locationCount === 0) {
          await prismaClient.location.create({
            data: {
              warehouseId: location.warehouseId,
              coordinates: `${first}-${QUADRUPLE_SPECIAL_SYMBOL}-${TRIPLE_SPECIAL_SYMBOL}`
            }
          })
        }
      }

      //If grandparent changed
      if (secondOld !== second) {
        const locationCount = await prismaClient.location.count({
          where: {
            warehouseId: location.warehouseId,
            coordinates: `${first}-${second}-${TRIPLE_SPECIAL_SYMBOL}`
          }
        })

        if (locationCount === 0) {
          await prismaClient.location.create({
            data: {
              warehouseId: location.warehouseId,
              coordinates: `${first}-${second}-${TRIPLE_SPECIAL_SYMBOL}`
            }
          })
        }
      }
    }

    if (locationDetails.coordinates) {
      await validateLocationDetails({
        existingLocationId: id,
        coordinates: locationDetails.coordinates,
        warehouseId: location.warehouseId
      })
    }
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

    const nullifyFields: { 
      mqBillable: string | null, 
      clientToInvoice: string | null, 
      cdc: string | null, 
      monthlyCost: string | null, 
      prefferedClient: string | null, 
      rightNeighbour: string | null, 
      leftNeighbour: string | null 
    } = {
      mqBillable: null,
      clientToInvoice: null,
      cdc: null,
      monthlyCost: null,
      prefferedClient: null,
      rightNeighbour: null,
      leftNeighbour: null
    }

    switch (locationDetails.type) {
      case 'Area Libera a forfait': 
        nullifyFields.mqBillable = locationDetails.mqBillable;
        nullifyFields.clientToInvoice = locationDetails.clientToInvoice;
        nullifyFields.cdc = locationDetails.cdc;
        nullifyFields.monthlyCost = locationDetails.monthlyCost;
        break;
      case 'Area Libera comune': 
        nullifyFields.mqBillable = locationDetails.mqBillable;
        nullifyFields.prefferedClient = locationDetails.prefferedClient;
        break;
      case 'Area organizzata': 
        nullifyFields.prefferedClient = locationDetails.prefferedClient;
        nullifyFields.rightNeighbour = locationDetails.rightNeighbour;
        nullifyFields.leftNeighbour = locationDetails.leftNeighbour;
        break;
    }

    return prismaClient.location.update({
      where: { id },
      data: {
        ...locationDetails,
        ...fileQuery,
        ...nullifyFields
      }
    })
  })
}

async function updateLocationFullStatus(locationId: string, isFull: boolean) {
  try {
    await prismaClient.location.update({
      where: { id: locationId },
      data: { isLocationFull: isFull }
    });
  } catch (error) {
    console.error('Failed to update isLocationFull status:', error);
    throw { statusCode: 500, message: 'Failed to update location status' };
  }
}

export { findLocationById, createLocation, deleteLocation, findAllLocations, findAllFreeLocations, modifyLocation, updateLocationFullStatus }
