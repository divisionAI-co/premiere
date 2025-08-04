import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import {
  categorizeByTypes,
  deleteFilesInStorageForEntity,
  getBase64FilesInStorageForEntity,
  removeUndefined,
  SPECIAL_LOCATION_COORDINATES
} from '@/utils'
import { generateEanCode, generateEanCodeAndSave } from '@services/storageObjectType/storageObjectType.utils'
import { findAllStorageObjectTypes } from '@services/storageObjectType/storageObjectType.service'
import fs from 'fs/promises'
import { checkFreeSpaceCreate, checkFreeSpaceUpdate } from '@/utils'
import { updateLocationFullStatus, updateIsFreeLocationNeighbours } from '../location/location.service'

const includes = {
  location: {
    select: {
      warehouse: { select: { name: true, id: true } },
      coordinates: true,
      note: true,
      type: true,
    }
  },
  storageObject: { include: { storageObjectType: true } }
}

async function findPalletById(
  id: string,
  pagination: {
    page: number
    pageSize: number
  },
  userFromToken: User,
  flag?: string,
  storageObjectCode?: string
) {
  const pallet = await findAllStorageObjectTypes(userFromToken!, pagination, flag, id, storageObjectCode)
  if (!pallet) {
    return null
  }
  const { data } = pallet

  const promises = data.map(async (el) => {
    el['file'] = (await getBase64FilesInStorageForEntity('storageObjectType', el.id)) || []
  })

  await Promise.all(promises)

  return pallet
}

async function findAllPallets(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  warehouseId?: string | string[],
  department?: string | string[],
  mqEffective?: string,
  mqBillable?: string,
  company?: string | string[],
  cdc?: string | string[]
) {
  let whereFilter = {}
  let location
  let queryUniqueObjectsForPallet = {}
  if (!cdc) cdc = ''
  if (department || company || cdc) {
    queryUniqueObjectsForPallet = {
      OR: [
        {
          storageObject: {
            some: {
              departmentId: department,
              mqEffective: mqEffective,
              mqBillable: mqBillable,
              company: company,
              cdc: cdc
            }
          }
        },
        {
          storageObject: {
            none: {}
          }
        }
      ]
    }
  }

  if (Array.isArray(warehouseId)) {
    location = warehouseId ? { warehouseId: { in: warehouseId } } : { warehouse: { clientCompanyId: { equals: null } } }
  } else {
    location = warehouseId ? { warehouseId } : { warehouse: { clientCompanyId: { equals: null } } }
  }
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { location }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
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
  // const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const pallets = await prismaClient.pallet.findMany({
    skip,
    where: { AND: [whereFilter, queryUniqueObjectsForPallet] },
    include: includes
  })
  const totalCount = await prismaClient.pallet.count({ where: { AND: [whereFilter, queryUniqueObjectsForPallet] } })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const dataToReturn = await Promise.all(
    pallets?.map(async ({ location, storageObject, ...others }) => ({
      ...others,
      ...location,
      note: others.note,
      file: (await getBase64FilesInStorageForEntity('pallet', others.id)) || [],
      warehouse: location.warehouse.name,
      warehouseDetails: location.warehouse,
      storageObjectType: categorizeByTypes(storageObject)
    }))
  )

  return {
    totalPages,
    currentPage: pagination.page,
    data: dataToReturn
  }
}

async function findPalletsForObjects(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  warehouseId?: string | string[],
  department?: string | string[],
  mqEffective?: string,
  mqBillable?: string,
  company?: string | string[],
  cdc?: string | string[]
) {
  let whereFilter = {}
  let location
  department === undefined ? null : department

  if (Array.isArray(warehouseId)) {
    location = warehouseId
      ? { location: { warehouseId: { in: warehouseId } } }
      : { location: { warehouse: { clientCompanyId: { equals: null } } } }
  } else {
    location = warehouseId
      ? { location: { warehouseId } }
      : { location: { warehouse: { clientCompanyId: { equals: null } } } }
  }

  whereFilter = {
    ...location,
    ...(department ? { departmentId: { in: Array.isArray(department) ? department : [department] } } : {}),
    ...(company ? { clientId: { in: Array.isArray(company) ? company : [company] } } : {}),
    ...(cdc ? { cdc: { in: Array.isArray(cdc) ? cdc : [cdc] } } : {})
  }
  if (Role.ADMIN === userFromToken.role) {
    // Admin has access to all data, so no additional filters needed.
    // The whereFilter remains as defined above.
  } else if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      ...whereFilter,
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
  } else if (Role.CLIENT === userFromToken.role) {
    whereFilter = {
      ...whereFilter,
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

  const pallets = await prismaClient.pallet.findMany({
    skip,
    // take: pagination.pageSize,
    where: whereFilter,
    include: {
      location: {
        select: {
          warehouse: {
            select: {
              name: true,
              id: true
            }
          },
          coordinates: true,
          note: true
        }
      },
      storageObject: {
        include: {
          storageObjectType: true
        }
      }
    }
  })

  // Count total pallets matching the filters for pagination
  const totalCount = await prismaClient.pallet.count({
    where: whereFilter
  })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  // Process the pallets data to include additional details
  const dataToReturn = await Promise.all(
    pallets?.map(async ({ location, storageObject, ...others }) => ({
      ...others,
      ...location,
      note: others.note,
      file: (await getBase64FilesInStorageForEntity('pallet', others.id)) || [],
      warehouse: location.warehouse.name,
      warehouseDetails: location.warehouse,
      storageObjectType: categorizeByTypes(storageObject)
    }))
  )

  return {
    totalPages,
    currentPage: pagination.page,
    data: dataToReturn
  }
}

async function findFlaggedPallets(userFromToken: User, warehouseId?: string | string[]) {
  let whereFilter = {}
  let location

  if (Array.isArray(warehouseId)) {
    location = warehouseId ? { warehouseId: { in: warehouseId } } : { warehouse: { clientCompanyId: { equals: null } } }
  } else {
    location = warehouseId ? { warehouseId } : { warehouse: { clientCompanyId: { equals: null } } }
  }
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { location }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      ...whereFilter,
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
      ...whereFilter,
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
  whereFilter = {
    ...whereFilter,
    flag: true
  }
  const pallets = await prismaClient.pallet.findMany({
    where: whereFilter,
    include: {
      ...includes,
      company: {
        select: {
          name: true
        }
      },
      department: {
        select: {
          name: true
        }
      },
      locationNeighbour: true,
    }
  })
  const dataToReturn = await Promise.all(
    pallets?.map(async ({ location, storageObject, ...others }) => ({
      ...others,
      ...location,
      note: others.note,
      file: (await getBase64FilesInStorageForEntity('pallet', others.id)) || [],
      warehouse: location.warehouse.name,
      warehouseDetails: location.warehouse,
      storageObjectType: categorizeByTypes(storageObject)
    }))
  )
  return {
    data: dataToReturn
  }
}

async function findNotFlaggedPallets(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  warehouseId?: string | string[]
) {
  let whereFilter = {}
  let location

  if (Array.isArray(warehouseId)) {
    location = warehouseId ? { warehouseId: { in: warehouseId } } : { warehouse: { clientCompanyId: { equals: null } } }
  } else {
    location = warehouseId ? { warehouseId } : { warehouse: { clientCompanyId: { equals: null } } }
  }
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { location }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      ...whereFilter,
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
      ...whereFilter,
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

  whereFilter = {
    ...whereFilter,
    flag: false
  }

  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const pallets = await prismaClient.pallet.findMany({
    skip,
    take,
    where: whereFilter,
    include: {
      ...includes,
      company: {
        select: {
          name: true
        }
      },
      department: {
        select: {
          name: true
        }
      },
      locationNeighbour: true,
    }
  })

  const totalCount = await prismaClient.pallet.count({ where: { AND: [whereFilter] } })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)

  const dataToReturn = await Promise.all(
    pallets?.map(async ({ location, storageObject, ...others }) => ({
      ...others,
      ...location,
      note: others.note,
      file: (await getBase64FilesInStorageForEntity('pallet', others.id)) || [],
      warehouse: location.warehouse.name,
      warehouseDetails: location.warehouse,
      locationType: location.type,
      storageObjectType: categorizeByTypes(storageObject)
    }))
  )

  return {
    totalPages,
    currentPage: pagination.page,
    data: dataToReturn
  }
}

async function createPallet(palletDetails: {
  locationId: string
  locationNeighbourId: string
  dimension: string
  isOccupiedBySingleObject?: boolean
  mqEffective: string
  mqBillable: string
  code?: string
  createdAt?: string
  note?: string
  clientId?: string
  cdc?: string
  departmentId?: string
}) {
  try {
    const location = await prismaClient.location.findUnique({
      where: { id: palletDetails.locationId },
      include: { pallet: true }
    })
    if (!location) {
      throw { statusCode: 404, message: 'Posizione non trovata!' }
    }
    if(location.type !== 'Area organizzata') {
      const hasEnoughSpace = await checkFreeSpaceCreate(palletDetails.locationId, palletDetails.mqEffective)
    
      if (!hasEnoughSpace) {
        throw { statusCode: 400, message: 'Spazio insufficiente per aggiungere il pallet.' }
      }
    }

    // if (location && location.pallet.length && location.coordinates !== SPECIAL_LOCATION_COORDINATES) {
    //   throw { statusCode: 400, message: 'Location coordinates are already used in this warehouse' }
    // }
    if (isNaN(Number(palletDetails.dimension))) throw { statusCode: 400, message: 'Invalid dimension' }
    // validateDimensions(palletDetails.dimension)

    //TODO: do not overwrite createdAt and code if they're sent
    if (palletDetails.createdAt) {
      if (isNaN(new Date(palletDetails.createdAt).getTime())) {
        throw { statusCode: 400, message: 'Invalid date format' }
      }
      //TODO: 2/2/2020 is saved as 01/02/2020 23:00:00. Fix it
      palletDetails.createdAt = new Date(palletDetails.createdAt).toISOString()
    }
    removeUndefined(palletDetails)

    let createdPallet
    if (palletDetails.code) {
      //Check if the code is unique
      if (await prismaClient.pallet.findFirst({ where: { code: palletDetails.code } }))
        throw { statusCode: 400, message: 'Esiste già un pallet con questo codice!' }

      createdPallet = await prismaClient.pallet.create({ data: { ...palletDetails } })
      if (location?.type === 'Area organizzata') {
        await updateFreeFieldLocationNeighbours(palletDetails.locationNeighbourId, false)
      }
      return createdPallet
    } else {
      // @ts-expect-error-error
      createdPallet = await generateEanCodeAndSave(8, palletDetails, 'code', async (object) => {
        const pallet = await prismaClient.pallet.create({ data: { ...object } })
        if (location?.type === 'Area organizzata') {
          await updateFreeFieldLocationNeighbours(palletDetails.locationNeighbourId, false)
        }
        return pallet
      })
    }
  } catch (error) {
    throw error
  }
}

async function deletePallet(id: string) {
  const pallet = await prismaClient.pallet.findFirst({ where: { id } })
  if (!pallet) {
    throw { statusCode: 400, message: 'Pallet non trovato.' }
  }
  const objectCount = await prismaClient.storageObject.count({
    where: {
      palletId: pallet.id
    }
  })
  if (objectCount) {
    throw {
      statusCode: 400,
      message:
        'Impossibile eliminare il pallet. È occupato da oggetti di archiviazione. Eliminare prima gli oggetti immagazzinati e poi il pallet.'
    }
  }
  //  if (pallet.code === SPECIAL_LOCATION_COORDINATES) {
  //   throw { statusCode: 400, message: 'Can not delete this pallet!' }
  //  }
  return prismaClient.$transaction(async () => {
    await deleteFilesInStorageForEntity('pallet', id)
    try {
      await prismaClient.pallet.delete({
        where: {
          id: pallet.id
        }
      })

      await updateFreeFieldLocationNeighbours(pallet.locationNeighbourId, true)
      // await updateIsFreeLocationNeighbours(pallet.locationId, false)

      if (pallet?.locationId) {
        await updateIsFreeLocationNeighbours(pallet.locationId, true)
      }
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Impossibile eliminare questo pallet!' }
    }
  })
}

async function modifyPallet(
  id: string,
  modifiedPallet: {
    locationId?: string | { set: string }
    locationNeighbourId: string
    dimension?: string
    isOccupiedBySingleObject?: boolean
    mqEffective: string
    mqBillable: string
    code?: string
    createdAt?: string
    note?: string
    fileIds?: string[]
    cdc: string | null
    clientId: string | null
    departmentId: string | null
  }
) {
  const oldClientId = await prismaClient.pallet.findFirst({
    where: {id: id},
    select: {clientId: true}
  })

  const oldDepartmentId = await prismaClient.pallet.findFirst({
    where: {id: id},
    select: {departmentId: true}
  })

  const oldCdc = await prismaClient.pallet.findFirst({
    where: {id: id},
    select: {cdc: true}
  })

  if(modifiedPallet.clientId !== oldClientId?.clientId || modifiedPallet.departmentId !== oldDepartmentId?.departmentId || modifiedPallet.cdc !== oldCdc?.cdc) {
    const storageObjectsPalletIds = await prismaClient.storageObject.findMany({
      select: {palletId: true}
    })
  
    const palletHasObject = storageObjectsPalletIds.some(it => it.palletId === id)
    if(palletHasObject) {
      throw { statusCode: 400, message: 'Bancale non vuoto - puoi cambiare Cliente, Dipartimento CDC sono in bancali vuoti' }
    }
  }

  const locationId =
    typeof modifiedPallet.locationId === 'string' ? modifiedPallet.locationId : modifiedPallet.locationId?.set

  const location = await prismaClient.location.findUnique({
    where: { id: locationId },
    include: { pallet: true }
  })
  if (location?.type !== 'Area organizzata' && locationId) {
    const hasFreeSpace = await checkFreeSpaceUpdate(locationId, id, modifiedPallet.mqEffective)
    if (!hasFreeSpace) {
      throw { statusCode: 400, message: 'Spazio insufficiente per aggiornare il bancale.' }
    }
  }

  const existingPallet = await prismaClient.pallet.findUnique({
    where: { id },
    select: { locationId: true, locationNeighbourId: true }
  })

    const palletLocationId = modifiedPallet.locationId as string
    const locationType = await prismaClient.location.findFirst({
      where: {
        id: palletLocationId
      },
      select: {
        type: true
      }
    })

    if(locationType?.type === 'Area organizzata') {
      if (existingPallet && existingPallet?.locationNeighbourId !== modifiedPallet.locationNeighbourId) {
        await updateFreeFieldLocationNeighbours(modifiedPallet.locationNeighbourId, false)
        await updateFreeFieldLocationNeighbours(existingPallet.locationNeighbourId, true)
      }
    }

  if (!existingPallet) {
    throw { statusCode: 404, message: 'Bancale non trovato' }
  }

  if (modifiedPallet.code === SPECIAL_LOCATION_COORDINATES) {
    throw { statusCode: 400, message: 'Impossibile modificare questo bancale!' }
  }
  if (modifiedPallet.locationId) {
    modifiedPallet.locationId = { set: modifiedPallet.locationId } as { set: string }
  }
  if (typeof modifiedPallet.code !== 'undefined') {
    if (!modifiedPallet.code) {
      modifiedPallet.code = generateEanCode()
    } else {
      //Check if the code is unique
      if (await prismaClient.pallet.findFirst({ where: { code: modifiedPallet.code, id: { not: id } } }))
        throw { statusCode: 400, message: 'Esiste già un bancale con questo codice' }
    }
  }
  if (modifiedPallet.createdAt) {
    const [year, month, day] = modifiedPallet.createdAt.split('-')
    const date = new Date(`${year}-${month}-${day}`)
    if (isNaN(date.getTime())) {
      throw { statusCode: 400, message: 'Invalid date format' }
    }
    modifiedPallet.createdAt = date.toISOString()
  }

  removeUndefined(modifiedPallet)
  return prismaClient.$transaction(async () => {
    let fileQuery = {}
    if (modifiedPallet.fileIds) {
      fileQuery = {
        file: {
          set: [],
          connect: modifiedPallet.fileIds.map((fileId) => ({ id: fileId }))
        }
      }
      const palletFiles = await prismaClient.file.findMany({ where: { palletId: id } })
      const filesToDelete = palletFiles.filter((file) => !modifiedPallet.fileIds?.includes(file.id))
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
    try {
      delete modifiedPallet.fileIds
      return await prismaClient.pallet.update({
        where: { id },
        data: { ...modifiedPallet, ...fileQuery }
      })
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Impossibile modificare il bancale' }
    }
  })
}

async function updateFreeFieldLocationNeighbours(locationNeighbourId: string, isFree: boolean) {
  const locationNeighbours = await prismaClient.locationNeighbours.findUnique({ where: { id: locationNeighbourId } })
  if (!locationNeighbours) {
    throw { statusCode: 400, message: 'Posizione non trovata.' }
  }

  const updatedRecord = await prismaClient.locationNeighbours.update({
    where: { id: locationNeighbourId },
    data: { free: isFree }
  })

  if (isFree === false || (updatedRecord.count === 3 && isFree === true)) {
    const freeIds = []
    if (updatedRecord.positionId1) freeIds.push(updatedRecord.positionId1)
    if (updatedRecord.positionId2) freeIds.push(updatedRecord.positionId2)
    if (updatedRecord.positionId3) freeIds.push(updatedRecord.positionId3)

    const updatedValues = await prismaClient.locationNeighbours.updateMany({
      where: {
        OR: [{ positionId1: { in: freeIds } }, { positionId2: { in: freeIds } }, { positionId3: { in: freeIds } }]
      },
      data: { free: isFree }
    })
  } else {
    const trippleRecord = await prismaClient.locationNeighbours.findFirst({
      where: {
        AND: [
          {
            OR: [
              { positionId1: updatedRecord.positionId1 },
              { positionId2: updatedRecord.positionId1 },
              { positionId3: updatedRecord.positionId1 }
            ]
          },
          {
            count: 3,
            warehouseId: updatedRecord.warehouseId
          }
        ]
      }
    })

    const singleRecords = await prismaClient.locationNeighbours.findMany({
      where: {
        AND: [
          {
            OR: [
              { positionId1: trippleRecord?.positionId1 },
              { positionId1: trippleRecord?.positionId2 || '' },
              { positionId1: trippleRecord?.positionId3 || '' }
            ]
          },
          {
            count: 1,
            warehouseId: updatedRecord.warehouseId
          }
        ]
      }
    })

    const availableIds = singleRecords.map((item) => item.positionId1)
    const allValues = await prismaClient.locationNeighbours.findMany({
      where: {
        OR: [
          { positionId1: { in: availableIds } },
          { positionId2: { in: availableIds } },
          { positionId3: { in: availableIds } }
        ]
      }
    })

    const freeNeighbourPositions = []
    for (let item of allValues) {
      if (item.count === 1) {
        //if what is coming is single and being checked towards single values
        if (
          item.positionId1 === updatedRecord.positionId1 ||
          (updatedRecord.positionId2 && item.positionId1 === updatedRecord.positionId2) ||
          (updatedRecord.positionId3 && item.positionId1 === updatedRecord.positionId3)
        ) {
          freeNeighbourPositions.push(item.id)
        }
      }

      if (item.count === 2) {
        if (updatedRecord.count === 1) {
          //if what is coming is single and it's checked with double
          if (item.positionId1 === updatedRecord.positionId1) {
            //if what is coming is single and is the first value of the double
            const element = singleRecords.find((i) => i.positionId1 === item.positionId2)
            if (element?.free) {
              freeNeighbourPositions.push(item.id)
            }
          }
          if (item.positionId2 === updatedRecord.positionId1) {
            //if what is coming is single and is the second value of the double
            const element = singleRecords.find((i) => i.positionId1 === item.positionId1)
            if (element?.free) {
              freeNeighbourPositions.push(item.id)
            }
          }
        }

        if (updatedRecord.count === 2) {
          if (item.positionId1 === updatedRecord.positionId1) {
            //if double checked is incoming double, make it free
            freeNeighbourPositions.push(item.id)
          } else {
            if (item.positionId1 === updatedRecord.positionId2) {
              // if first double is coming and being checked with second double
              const element = singleRecords.find((i) => i.positionId1 === item.positionId2)
              if (element?.free) {
                freeNeighbourPositions.push(item.id)
              }
            } else {
              // if second double is coming and being checked with first double
              const element = singleRecords.find((i) => i.positionId1 === item.positionId1)
              if (element?.free) {
                freeNeighbourPositions.push(item.id)
              }
            }
          }
        }
      }

      if (item.count === 3) {
        if (updatedRecord.count === 1) {
          //if all single different than what is being changed are free, the triple should be free
          let isTripleFree = true
          for (const single of singleRecords) {
            if (!single.free && single.positionId1 != updatedRecord.positionId1) {
              isTripleFree = false
              break
            }
          }
          if (isTripleFree) {
            freeNeighbourPositions.push(item.id)
          }
        }
        if (updatedRecord.count === 2) {
          if (item.positionId1 === updatedRecord.positionId1) {
            // First double check versus triple
            const element = singleRecords.find((i) => i.positionId1 === item.positionId3)
            if (element?.free) {
              freeNeighbourPositions.push(item.id)
            }
          } else {
            //second double check versus triple
            const element = singleRecords.find((i) => i.positionId1 === item.positionId1)
            if (element?.free) {
              freeNeighbourPositions.push(item.id)
            }
          }
        }
      }
    }

    // generate prisma query
    await prismaClient.locationNeighbours.updateMany({
      where: { id: { in: freeNeighbourPositions } },
      data: { free: true }
    })
  }
}

export {
  findPalletById,
  createPallet,
  deletePallet,
  findAllPallets,
  findPalletsForObjects,
  findFlaggedPallets,
  findNotFlaggedPallets,
  modifyPallet
}
