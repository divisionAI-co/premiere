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
import { updateLocationFullStatus } from '../location/location.service'

const includes = {
  location: {
    select: {
      warehouse: { select: { name: true, id: true } },
      coordinates: true,
      note: true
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
    page: number;
    pageSize: number;
  },
  warehouseId?: string | string[],
  department?: string | string[],
  mqEffective?: string,
  mqBillable?: string,
  company?: string | string[],
  cdc?: string | string[]
) {
  let whereFilter = {};
  let location;
  department === undefined ? null : department;

  if (Array.isArray(warehouseId)) {
    location = warehouseId
      ? { location: { warehouseId: { in: warehouseId } } }
      : { location: { warehouse: { clientCompanyId: { equals: null } } } };
  } else {
    location = warehouseId
      ? { location: { warehouseId } }
      : { location: { warehouse: { clientCompanyId: { equals: null } } } };
  }

  whereFilter = {
    ...location,
    ...(department ? { departmentId: { in: Array.isArray(department) ? department : [department] } } : {}),
    ...(company ? { clientId: { in: Array.isArray(company) ? company : [company] } } : {}),
    ...(cdc ? { cdc: { in: Array.isArray(cdc) ? cdc : [cdc] } } : {})
  };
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
    };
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
    };
  }

  pagination.page = pagination.page < 0 ? 1 : pagination.page;
  const skip = (pagination.page - 1) * pagination.pageSize;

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
  });

  // Count total pallets matching the filters for pagination
  const totalCount = await prismaClient.pallet.count({
    where: whereFilter
  });
  const totalPages = Math.ceil(totalCount / pagination.pageSize);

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
  );

  return {
    totalPages,
    currentPage: pagination.page,
    data: dataToReturn
  };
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
      }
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
      }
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
  locationNeighbourId: string,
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
    const hasEnoughSpace = await checkFreeSpaceCreate(palletDetails.locationId, palletDetails.mqEffective)

    if (!hasEnoughSpace) {
      throw { statusCode: 400, message: 'Not enough space to add the pallet.' }
    }

    const location = await prismaClient.location.findUnique({
      where: { id: palletDetails.locationId },
      include: { pallet: true }
    })
    if (!location) {
      throw { statusCode: 404, message: 'Location not found!' }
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
  
    if (palletDetails.code) {
      //Check if the code is unique
      if (await prismaClient.pallet.findFirst({ where: { code: palletDetails.code } }))
        throw { statusCode: 400, message: 'Pallet with this code already exists' }
      return prismaClient.pallet.create({ data: { ...palletDetails } })
    } else {
      // @ts-expect-error-error
      return generateEanCodeAndSave(8, palletDetails, 'code', (object) => {
        return prismaClient.pallet.create({ data: { ...object } })
      })
    }
  } catch (error) {
    throw error
  }
}

async function deletePallet(id: string) {
  const pallet = await prismaClient.pallet.findFirst({ where: { id } })
  if (!pallet) {
    throw { statusCode: 400, message: 'Pallet not found.' }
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
        'Cannot delete the pallet. It is occupied by storage objects. Please first delete the storage objects then the pallet.'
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

      if(pallet?.locationId) {
        await updateLocationFullStatus(pallet.locationId, false)
      }
    } catch (error) {
      console.error(error)
      throw { statusCode: 400, message: 'Can not delete this pallet!' }
    }
  })
}

async function modifyPallet(
  id: string,
  modifiedPallet: {
    locationId?: string | { set: string }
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
  const existingPallet = await prismaClient.pallet.findUnique({
    where: { id },
    select: { locationId: true },
  });

  if(!existingPallet) {
    throw { statusCode: 404, message: 'Pallet not found'}
  }

  const locationId = typeof modifiedPallet.locationId === 'string' ? modifiedPallet.locationId : modifiedPallet.locationId?.set;

  if (locationId && existingPallet.locationId !== locationId) {
    await updateLocationFullStatus(existingPallet.locationId, false)

    const hasFreeSpace = await checkFreeSpaceUpdate(locationId, id, modifiedPallet.mqEffective);
    if (!hasFreeSpace) {
      throw { statusCode: 400, message: 'Spazio non sufficiente nella posizione per ospitare il bancale' };
    }
  } else if (locationId) {
    const hasFreeSpace = await checkFreeSpaceUpdate(locationId, id, modifiedPallet.mqEffective);
    if (!hasFreeSpace) {
      throw { statusCode: 400, message: 'Spazio non sufficiente nella posizione per ospitare il bancale' };
    }
  } 


  if (modifiedPallet.code === SPECIAL_LOCATION_COORDINATES) {
    throw { statusCode: 400, message: 'Can not modify this pallet!' }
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
        throw { statusCode: 400, message: 'Pallet with this code already exists' }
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
        await Promise.all(filesToDelete.map((file) => fs.unlink(file.path)))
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
      throw { statusCode: 400, message: 'Could not modify pallet' }
    }
  })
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
