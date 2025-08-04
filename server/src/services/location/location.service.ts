import {
  DOUBLE_SPECIAL_SYMBOL,
  QUADRUPLE_SPECIAL_SYMBOL,
  TRIPLE_SPECIAL_SYMBOL,
  getSpecialValueCoordinates,
  validateLocationDetails
} from './location.utils'
import prismaClient from '../../../prisma/client'
import { Role, User, Location as prismaLocation } from '@prisma/client'
import { deleteFilesInStorageForEntity, getBase64FilesInStorageForEntity, SPECIAL_LOCATION_COORDINATES } from '@/utils'
import fs from 'fs/promises'
import { generateName, sortPositions, generateKey } from '../../utils/helperFunctionsNeighbours'
import { Location } from '../../types/index'
import warehouseRouter from '@/routes/warehouse/warehouse.controller'
const { v4: uuidv4 } = require('uuid')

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
        include: {
          locationNeighbour: true,
          department: true,
          company: true
        }
      }
    }
  })

  const newLocations = locations.reduce((a: { [key: string]: (typeof locations)[0] }, b) => {
    a[b.id] = b
    return a
  }, {})

  const procesedPalletIds: string[] = []

  locations.forEach((location) => {
    location.pallet.forEach((pallet) => {
      if (!procesedPalletIds.includes(pallet.id)) {
        if (pallet.locationNeighbour.positionId1 !== location.id) {
          newLocations[pallet.locationNeighbour.positionId1].pallet.push(pallet)
        }
        if (pallet.locationNeighbour.positionId2 && pallet.locationNeighbour.positionId2 !== location.id) {
          newLocations[pallet.locationNeighbour.positionId2].pallet.push(pallet)
        }
        if (pallet.locationNeighbour.positionId3 && pallet.locationNeighbour.positionId3 !== location.id) {
          newLocations[pallet.locationNeighbour.positionId3].pallet.push(pallet)
        }

        procesedPalletIds.push(pallet.id)
      }
    })
  })

  const totalCount = await prismaClient.location.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const locationsWithImages = await Promise.all(
    locations.map(async (location) => {
      try {
        const file = (await getBase64FilesInStorageForEntity('location', location.id)) || []
        return { ...location, file }
      } catch (error) {
        console.error(`Error fetching file for location ${location.id}:`, error)
        return { ...location, file: [] }
      }
    })
  )

  const sortedLocationsWithImages = locationsWithImages.sort((a, b) => a.coordinates.localeCompare(b.coordinates))

  return { totalPages, currentPage: pagination.page, data: sortedLocationsWithImages }
}

async function findAllFreeLocations(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  locationDetails: {
    warehouseId: string
    mqEffective: string
    showJollyLocations?: string
    type: string
    companyId: string
    cdc: string,
    coordinates: string,
  }
) {
  const cdc = locationDetails.cdc === '' ? null : locationDetails.cdc
  const coordinates = locationDetails.coordinates ?? locationDetails.coordinates

  if (!locationDetails.mqEffective) {
    throw { statusCode: 400, message: 'Please provide value mq effective' }
  }
  if (!locationDetails.warehouseId) {
    throw { statusCode: 400, message: 'Missing warehouse' }
  }

  let whereFilter = {}
  let mqEffective = Number(locationDetails.mqEffective)
  let validLocations: prismaLocation[] = []
  let validLocationAreaComune: prismaLocation[] = []

  if (locationDetails.type === 'Area Libera a forfait') {
    if (locationDetails.companyId || cdc) {
      validLocations = await prismaClient.location.findMany({
        where: {
          AND: [
            { clientToInvoice: locationDetails.companyId },
            { cdc: cdc },
            { warehouseId: locationDetails.warehouseId }
          ]
        }
      })
    }
    const locationIds = validLocations.map((location: prismaLocation) => location.id)
    if (locationIds) {
      if(coordinates) {
        whereFilter = {
          ...whereFilter,
          OR: [
            {
              AND: [
                { warehouseId: locationDetails.warehouseId },
                { count: 4 },
                { positionId1: { in: locationIds } },
                { free: true }
              ]
            },
            { AND: [{ name: coordinates }, { warehouseId: locationDetails.warehouseId }] }
          ]
        }
      } else {
        whereFilter = {
          ...whereFilter,
          AND: [
            { warehouseId: locationDetails.warehouseId },
            { count: 4 },
            { positionId1: { in: locationIds } },
            { free: true }
          ]
        }
      }
    }
  }

  if (locationDetails.type === 'Area organizzata') {
    if (mqEffective === 1 || mqEffective === 2 || mqEffective === 3) {
      if(coordinates) {
        whereFilter = {
          ...whereFilter,
          OR: [
            { AND: [{ warehouseId: locationDetails.warehouseId }, { count: mqEffective }, { free: true }] },
            { AND: [{ name: coordinates }, { warehouseId: locationDetails.warehouseId }] }
          ]
        }
      } else {
        whereFilter = {
          ...whereFilter,
          AND: [{ warehouseId: locationDetails.warehouseId }, { count: mqEffective }, { free: true }]
        }
      }
    } else {
      return { totalPages: 0, currentPage: pagination.page, data: [] }
    }
  }

  if (locationDetails.type === 'Area Libera comune') {
    validLocationAreaComune = await prismaClient.location.findMany({
      where: { AND: [{ warehouseId: locationDetails.warehouseId }, { type: 'Area Libera comune' }] }
    })

    const locationIds = validLocationAreaComune.map((location: prismaLocation) => location.id)
    if (locationIds) {
      if(coordinates) {
        whereFilter = {
          ...whereFilter,
          OR: [
            {
              AND: [
                { warehouseId: locationDetails.warehouseId },
                { count: 4 },
                { positionId1: { in: locationIds } },
                { free: true }
              ]
            },
            { AND: [{ name: coordinates }, { warehouseId: locationDetails.warehouseId }] }
          ]
        }
      } else {
        whereFilter = {
          ...whereFilter,
          AND: [
            { warehouseId: locationDetails.warehouseId },
            { count: 4 },
            { positionId1: { in: locationIds } },
            { free: true }
          ]
        }
      }
    }
  }

  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const locations = await prismaClient.locationNeighbours.findMany({
    skip,
    // take,
    where: whereFilter,
    orderBy: {
      name: 'asc'
    }
  })
  const totalCount = await prismaClient.locationNeighbours.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  return { totalPages, currentPage: pagination.page, data: locations }
}

async function getLocationNeighbours(locationDetails: {
  id: string
  warehouseId: string
  rightNeighbour: string
  leftNeighbour: string
}) {
  let result = []
  try {
    if (locationDetails.leftNeighbour) {
      const leftNeighbour = await prismaClient.location.findFirst({
        where: { AND: [{ coordinates: locationDetails.leftNeighbour }, { warehouseId: locationDetails.warehouseId }] }
      })
      result.push(leftNeighbour)
    }
    if (locationDetails.rightNeighbour) {
      const rightNeighbour = await prismaClient.location.findFirst({
        where: { AND: [{ coordinates: locationDetails.rightNeighbour }, { warehouseId: locationDetails.warehouseId }] }
      })
      result.push(rightNeighbour)
    }

    return result
  } catch (error) {
    console.error('Failed to update isLocationFull status:', error)
    throw { statusCode: 500, message: 'Failed to update location status' }
  }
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
  if (
    locationDetails.type === 'Area organizzata' &&
    locationDetails.rightNeighbour != null &&
    locationDetails.leftNeighbour != null &&
    locationDetails.rightNeighbour === locationDetails.leftNeighbour
  ) {
    throw { statusCode: 400, message: 'La posizione non può avere lo stesso vicino a sinistra e a destra' }
  }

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

    const location = await prismaClient.location.create({ data: locationDetails })

    if (locationDetails.leftNeighbour) {
      const leftNeighbour = await prismaClient.location.findFirst({
        where: {
          AND: [{ coordinates: locationDetails.leftNeighbour }, { warehouseId: locationDetails.warehouseId }]
        }
      })

      if (leftNeighbour) {
        await prismaClient.location.update({
          where: { id: leftNeighbour.id },
          data: { rightNeighbour: location.coordinates }
        })
      }
    }

    if (locationDetails.rightNeighbour) {
      const rightNeighbour = await prismaClient.location.findFirst({
        where: {
          AND: [{ coordinates: locationDetails.rightNeighbour }, { warehouseId: locationDetails.warehouseId }]
        }
      })

      if (rightNeighbour) {
        await prismaClient.location.update({
          where: { id: rightNeighbour.id },
          data: { leftNeighbour: location.coordinates }
        })
      }
    }

    const newNeighbours = await generateNeighbours(location.id)
    await insertNewNeighbours(newNeighbours, locationDetails.warehouseId)
    if (location.type !== 'Area organizzata') {
      await prismaClient.locationNeighbours.updateMany({
        where: {
          positionId1: location.id
        },
        data: {
          count: 4
        }
      })
    }
    return location
  })
}

async function findNeighbours(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  neighbourDetails: {
    warehouseId: string
    neighbourPosition: string
    count: string
    exclude: string
    coordinates: string
  }
) {
  let paramCount = parseInt(neighbourDetails.count)
  let validLocations: any = []

  // Step 1: Fetch valid locations based on neighbour position
  if (neighbourDetails?.neighbourPosition === 'right') {
    validLocations = await prismaClient.location.findMany({
      where: {
        AND: [
          { warehouseId: neighbourDetails.warehouseId },
          { leftNeighbour: null },
          { coordinates: { startsWith: neighbourDetails.coordinates } }
        ]
      }
    })
  }
  if (neighbourDetails?.neighbourPosition === 'left') {
    validLocations = await prismaClient.location.findMany({
      where: {
        AND: [
          { warehouseId: neighbourDetails.warehouseId },
          { rightNeighbour: null },
          { coordinates: { startsWith: neighbourDetails.coordinates } }
        ]
      }
    })
  }

  // Step 2: Extract position IDs
  let positionIds = validLocations.map((location: Location) => location.id)

  const filteredPositionIds: any = []

  for (const positionId of positionIds) {
    const neighbours = await prismaClient.locationNeighbours.findMany({
      where: {
        warehouseId: neighbourDetails.warehouseId,
        OR: [{ positionId1: positionId }, { positionId2: positionId }, { positionId3: positionId }]
      },
      orderBy: {
        count: 'desc'
      }
    })

    // Only proceed if positionId is found in neighbours
    if (neighbours.length > 0) {
      // Get the first value from the ordered array ( the highest count)
      const highestCount = neighbours[0].count

      // Step 3: Check if highestCount + paramCount < 4, if so, include the positionId
      if (highestCount + paramCount < 4) {
        filteredPositionIds.push(positionId)
      }
    }
  }

  const matchedLocations = validLocations.filter((location: prismaLocation) => {
    const isExcluded = location.coordinates === neighbourDetails.exclude
    return filteredPositionIds.includes(location.id) && !isExcluded
  })

  return {
    currentPage: pagination.page,
    validNeighbours: matchedLocations
  }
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
    warehouseId: string
  }
) {
  if (
    locationDetails.type === 'Area organizzata' &&
    locationDetails.rightNeighbour != null &&
    locationDetails.leftNeighbour != null &&
    locationDetails.rightNeighbour === locationDetails.leftNeighbour
  ) {
    throw { statusCode: 400, message: 'La posizione non può avere lo stesso vicino a sinistra e a destra' }
  }

  const location = await prismaClient.location.findUnique({ where: { id } })
  if (!location) {
    throw { statusCode: 400, message: 'Location not found.' }
  }

  const palletCount = await prismaClient.pallet.count({
    where: { locationId: id }
  })

  if (palletCount > 0) {
    throw {
      statusCode: 400,
      message: 'Non puoi cambiare questa posizione perché contiene un bancale'
    }
  }

  const [firstOld, secondOld, thirdOld] = location.coordinates.split('-')

  return prismaClient.$transaction(async () => {
    let coordinatesChanged = false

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

      coordinatesChanged = firstOld !== first || secondOld !== second || thirdOld !== third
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

    if (locationDetails.fileIds) {
      delete locationDetails.fileIds
    }

    const nullifyFields: {
      mqBillable: string | null
      clientToInvoice: string | null
      cdc: string | null
      monthlyCost: string | null
      prefferedClient: string | null
      rightNeighbour: string | null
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
        nullifyFields.mqBillable = locationDetails.mqBillable
        nullifyFields.clientToInvoice = locationDetails.clientToInvoice
        nullifyFields.cdc = locationDetails.cdc
        nullifyFields.monthlyCost = locationDetails.monthlyCost
        break
      case 'Area Libera comune':
        nullifyFields.mqBillable = locationDetails.mqBillable
        nullifyFields.prefferedClient = locationDetails.prefferedClient
        break
      case 'Area organizzata':
        nullifyFields.prefferedClient = locationDetails.prefferedClient
        nullifyFields.rightNeighbour = locationDetails.rightNeighbour
        nullifyFields.leftNeighbour = locationDetails.leftNeighbour
        break
    }

    const updatedLocation = await prismaClient.location.update({
      where: { id },
      data: {
        ...locationDetails,
        ...fileQuery,
        ...nullifyFields
      }
    })

    if (coordinatesChanged) {
      await handleCoordinatesChange(location, locationDetails, id)
    }

    await handleNeighboursChange(location, locationDetails, id)

    const newCombinations = await generateNeighbours(updatedLocation.id)
    await insertNewNeighbours(newCombinations, locationDetails.warehouseId)
    return updatedLocation
  })
}

async function handleCoordinatesChange(oldLocation: any, newLocation: any, locationId: string) {
  await prismaClient.location.updateMany({
    where: {
      warehouseId: oldLocation.warehouseId,
      rightNeighbour: oldLocation.coordinates
    },
    data: {
      rightNeighbour: newLocation.coordinates
    }
  })

  await prismaClient.location.updateMany({
    where: {
      warehouseId: oldLocation.warehouseId,
      leftNeighbour: oldLocation.coordinates
    },
    data: {
      leftNeighbour: newLocation.coordinates
    }
  })

  const positions = [newLocation.coordinates, newLocation.leftNeighbour, newLocation.rightNeighbour].filter(Boolean)

  await prismaClient.locationNeighbours.updateMany({
    where: {
      AND: [
        { warehouseId: newLocation.warehouseId },
        { OR: [{ positionId1: locationId }, { positionId2: locationId }, { positionId3: locationId }] },
        { OR: [{ count: 2 }, { count: 3 }] }
      ]
    },
    data: {
      name: generateName(positions)
    }
  })

  await prismaClient.locationNeighbours.updateMany({
    where: {
      AND: [
        { warehouseId: newLocation.warehouseId },
        { OR: [{ positionId1: locationId }, { positionId2: locationId }, { positionId3: locationId }] },
        { count: 1 }
      ]
    },
    data: {
      name: newLocation.coordinates
    }
  })
}

async function handleNeighboursChange(oldLocation: any, newLocation: any, locationId: string) {
  let oldLeftNeighbour
  let oldRightNeighbour

  if (oldLocation.rightNeighbour) {
    oldRightNeighbour = await prismaClient.location.findFirst({
      where: {
        AND: [{ coordinates: oldLocation.rightNeighbour }, { warehouseId: newLocation.warehouseId }]
      }
    })
  }

  if (oldLocation.leftNeighbour) {
    oldLeftNeighbour = await prismaClient.location.findFirst({
      where: {
        AND: [{ coordinates: oldLocation.leftNeighbour }, { warehouseId: newLocation.warehouseId }]
      }
    })
  }

    await prismaClient.locationNeighbours.deleteMany({
    where: {
      AND: [
        { OR: [{ positionId1: locationId }, { positionId2: locationId }, { positionId3: locationId }] },
        { OR: [{ count: 3 }, { count: 2 }] }
      ]
    }
  })

  if (newLocation.leftNeighbour === null || newLocation.rightNeighbour === null) {
    await prismaClient.locationNeighbours.deleteMany({
      where: {
        AND: [
          { OR: [{ positionId1: locationId }, { positionId2: locationId }, { positionId3: locationId }] },
          { count: 3 }
        ]
      }
    })

    await prismaClient.locationNeighbours.deleteMany({
      where: {
        OR: [
          { AND: [{ positionId1: locationId }, { positionId2: oldLeftNeighbour?.id }] },
          { AND: [{ positionId1: oldLeftNeighbour?.id }, { positionId2: locationId }] },
          { AND: [{ positionId1: locationId }, { positionId2: oldRightNeighbour?.id }] },
          { AND: [{ positionId1: oldRightNeighbour?.id }, { positionId2: locationId }] }
        ]
      }
    })
  }

  if (newLocation.rightNeighbour !== oldLocation.rightNeighbour) {
    if (oldRightNeighbour) {
      await prismaClient.location.update({
        where: {
          id: oldRightNeighbour.id
        },
        data: {
          leftNeighbour: null
        }
      })
    }

    if (newLocation.rightNeighbour) {
      const newRightNeighbour = await prismaClient.location.findFirst({
        where: {
          AND: [{ coordinates: newLocation.rightNeighbour }, { warehouseId: newLocation.warehouseId }]
        }
      })

      if (newRightNeighbour) {
        await prismaClient.location.update({
          where: { id: newRightNeighbour.id },
          data: { leftNeighbour: newLocation.coordinates }
        })
      }
    }
  }

  if (newLocation.leftNeighbour !== oldLocation.leftNeighbour) {
    if (oldLeftNeighbour) {
      await prismaClient.location.update({
        where: {
          id: oldLeftNeighbour.id
        },
        data: {
          rightNeighbour: null
        }
      })
    }

    if (newLocation.leftNeighbour) {
      const newLeftNeighbour = await prismaClient.location.findFirst({
        where: {
          AND: [{ coordinates: newLocation.leftNeighbour }, { warehouseId: newLocation.warehouseId }]
        }
      })

      if (newLeftNeighbour) {
        await prismaClient.location.update({
          where: { id: newLeftNeighbour.id },
          data: { rightNeighbour: newLocation.coordinates }
        })
      }
    }
  }

  if (newLocation.leftNeighbour && newLocation.rightNeighbour === null) {
    const newLeftNeighbour = await prismaClient.location.findFirst({
      where: {
        AND: [{ coordinates: newLocation.leftNeighbour }, { warehouseId: newLocation.warehouseId }]
      }
    })

    if (newLeftNeighbour?.leftNeighbour) {
      if (newLeftNeighbour?.leftNeighbour != null) {
        const leftLeftNeighbour = await prismaClient.location.findFirst({
          where: {
            AND: [{ coordinates: newLeftNeighbour.leftNeighbour }, { warehouseId: newLeftNeighbour.warehouseId }]
          }
        })

        const positions = [newLeftNeighbour.leftNeighbour, newLocation.leftNeighbour, newLocation.coordinates].filter(
          Boolean
        )
        const name = generateName(positions)

        await prismaClient.locationNeighbours.create({
          data: {
            id: uuidv4(),
            positionId1: leftLeftNeighbour!.id,
            positionId2: newLeftNeighbour.id,
            positionId3: locationId,
            free: true,
            priority: 1,
            count: 3,
            warehouseId: newLocation.warehouseId,
            name: name
          }
        })
      }
    }
  }

  if (newLocation.rightNeighbour && newLocation.leftNeighbour === null) {
    const newRightNeighbour = await prismaClient.location.findFirst({
      where: {
        AND: [{ coordinates: newLocation.rightNeighbour }, { warehouseId: newLocation.warehouseId }]
      }
    })

    if (newRightNeighbour?.rightNeighbour) {
      if (newRightNeighbour?.rightNeighbour != null) {
        const rightRightNeighbour = await prismaClient.location.findFirst({
          where: {
            AND: [{ coordinates: newRightNeighbour.rightNeighbour }, { warehouseId: newRightNeighbour.warehouseId }]
          }
        })
        const positions = [
          newLocation.coordinates,
          newLocation.rightNeighbour,
          newRightNeighbour.rightNeighbour
        ].filter(Boolean)
        const name = generateName(positions)

        await prismaClient.locationNeighbours.create({
          data: {
            id: uuidv4(),
            positionId1: locationId,
            positionId2: newRightNeighbour.id,
            positionId3: rightRightNeighbour?.id,
            free: true,
            priority: 1,
            count: 3,
            warehouseId: newLocation.warehouseId,
            name: name
          }
        })
      }
    }
  }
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
    throw { statusCode: 400, message: 'Impossibile eliminare questa posizione!' }
  }
  const storageObjectsCount = await prismaClient.storageObject.count({ where: { pallet: { locationId: location.id } } })
  if (storageObjectsCount) {
    throw {
      statusCode: 400,
      message:
        'Impossibile eliminare la posizione. È occupato da un pallet con oggetti. Elimina prima gli oggetti nel pallet e poi la posizione.'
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

      await prismaClient.location.updateMany({
        where: {
          warehouseId: location.warehouseId,
          OR: [{ rightNeighbour: location.coordinates }]
        },
        data: {
          rightNeighbour: null,
        }
      })

      await prismaClient.location.updateMany({
        where: {
          warehouseId: location.warehouseId,
          OR: [{ leftNeighbour: location.coordinates }]
        },
        data: {
          leftNeighbour: null,
        }
      })

      await prismaClient.locationNeighbours.deleteMany({
        where: {
          OR: [{ positionId1: id }, { positionId2: id }, { positionId3: id }]
        }
      })
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Impossibile eliminare questa posizione!' }
    }
  })
}

async function updateLocationFullStatus(locationId: string, isFull: boolean) {
  try {
    await prismaClient.location.update({
      where: { id: locationId },
      data: { isLocationFull: isFull }
    })
  } catch (error) {
    console.error('Impossibile aggiornare lo stato isLocationFull:', error)
    throw { statusCode: 500, message: 'Impossibile aggiornare lo stato della posizione' }
  }
}

async function getExistingNeighbours(warehouseId: string) {
  return prismaClient.locationNeighbours.findMany({
    where: {
      warehouseId
    }
  })
}

async function insertNewNeighbours(newNeighbours: any[], warehouseId: string) {
  const existingNeighbours = await getExistingNeighbours(warehouseId)

  // Create a map for quick lookup using generateKey to ensure consistency
  const existingMap = new Map(
    existingNeighbours.map((neighbour) => [
      generateKey(
        sortPositions([neighbour.positionId1, neighbour.positionId2, neighbour.positionId3]),
        neighbour.warehouseId
      ),
      neighbour
    ])
  )

  // Filter out new records that are already present in the map
  const newRecordsToInsert = newNeighbours.filter((neighbour) => {
    const key = generateKey(
      sortPositions([neighbour.positionId1, neighbour.positionId2, neighbour.positionId3]),
      neighbour.warehouseId
    )
    return !existingMap.has(key)
  })

  if (newRecordsToInsert.length > 0) {
    await prismaClient.locationNeighbours.createMany({
      data: newRecordsToInsert,
      skipDuplicates: true
    })
  }
}

async function generateNeighbours(locationId: string) {
  const res = await prismaClient.$queryRaw<Location[]>`
  SELECT
    loc.id,
    loc.coordinates,
    loc."leftNeighbour",
    loc."rightNeighbour",
    loc."warehouseId",
    left_loc.id AS "leftNeighbourId",
    right_loc.id AS "rightNeighbourId"
  FROM
  public."Location" loc
  LEFT JOIN public."Location" left_loc
      ON (loc."leftNeighbour" = left_loc.coordinates AND loc."warehouseId" = left_loc."warehouseId")
  LEFT JOIN public."Location" right_loc
      ON (loc."rightNeighbour" = right_loc.coordinates AND loc."warehouseId" = right_loc."warehouseId")
    WHERE loc.id = ${locationId};
`

  const transformedRows: any = []
  const uniqueCombinations = new Set()

  const generateRows = (row: any) => {
    const singleKey = generateKey([row.coordinates], row.warehouseId)
    if (!uniqueCombinations.has(singleKey)) {
      uniqueCombinations.add(singleKey)
      transformedRows.push({
        id: uuidv4(),
        positionId1: row.id,
        positionId2: null,
        positionId3: null,
        free: true,
        priority: 1,
        count: 1,
        warehouseId: row.warehouseId,
        name: generateName([row.coordinates])
      })
    }

    if (row.leftNeighbour || row.rightNeighbour) {
      const leftKey = generateKey([row.leftNeighbour, row.coordinates], row.warehouseId)
      const rightKey = generateKey([row.coordinates, row.rightNeighbour], row.warehouseId)
      const tripletKey = generateKey([row.leftNeighbour, row.coordinates, row.rightNeighbour], row.warehouseId)

      if (row.leftNeighbour && !uniqueCombinations.has(leftKey)) {
        uniqueCombinations.add(leftKey)
        transformedRows.push({
          id: uuidv4(),
          positionId1: row.leftNeighbourId,
          positionId2: row.id,
          positionId3: null,
          free: true,
          priority: 1,
          count: 2,
          warehouseId: row.warehouseId,
          name: generateName([row.leftNeighbour, row.coordinates])
        })
      }

      if (row.rightNeighbour && !uniqueCombinations.has(rightKey)) {
        uniqueCombinations.add(rightKey)
        transformedRows.push({
          id: uuidv4(),
          positionId1: row.id,
          positionId2: row.rightNeighbourId,
          positionId3: null,
          free: true,
          priority: 1,
          count: 2,
          warehouseId: row.warehouseId,
          name: generateName([row.coordinates, row.rightNeighbour])
        })
      }

      if (row.leftNeighbour && row.rightNeighbour && !uniqueCombinations.has(tripletKey)) {
        uniqueCombinations.add(tripletKey)
        transformedRows.push({
          id: uuidv4(),
          positionId1: row.leftNeighbourId,
          positionId2: row.id,
          positionId3: row.rightNeighbourId,
          free: true,
          priority: 1,
          count: 3,
          warehouseId: row.warehouseId,
          name: generateName([row.leftNeighbour, row.coordinates, row.rightNeighbour])
        })
      }
    }
  }

  res.forEach((row) => generateRows(row))

  return transformedRows
}

async function updateIsFreeLocationNeighbours(locationId: string, isFull: boolean) {
  try {
    // Use findFirst + update to avoid trigger issues with updateMany
    const existingNeighbour = await prismaClient.locationNeighbours.findFirst({
      where: { positionId1: locationId }
    })
    
    if (existingNeighbour) {
      await prismaClient.locationNeighbours.update({
        where: { id: existingNeighbour.id },
        data: {
          free: isFull
        }
      })
    } else {
      console.warn(`No LocationNeighbours record found for locationId: ${locationId}`)
    }
  } catch (error) {
    console.error('Impossibile aggiornare lo stato isLocationFull:', error)
    throw { statusCode: 500, message: 'Impossibile aggiornare lo stato della posizione' }
  }
}

export {
  findLocationById,
  createLocation,
  deleteLocation,
  findAllLocations,
  findAllFreeLocations,
  getLocationNeighbours,
  modifyLocation,
  findNeighbours,
  updateLocationFullStatus,
  updateIsFreeLocationNeighbours
}
