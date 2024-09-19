import { Role, User } from '@prisma/client'
import prismaClient from '../../../prisma/client'
import { removeUndefined, SPECIAL_LOCATION_COORDINATES } from '@/utils'
import { createPallet } from '@services/pallet/pallet.service'

async function findAllWarehouses(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  clientCompanyId?: string,
  orderBy?: string,
  withPremiereMagazines?: string
) {
  let warehousesToIncludeQuery
  if (clientCompanyId) {
    warehousesToIncludeQuery = { clientCompanyId }
    if (withPremiereMagazines === 'true') {
      warehousesToIncludeQuery = {
        OR: [{ clientCompanyId }, { clientCompanyId: { equals: null } }]
      }
    }
  } else {
    warehousesToIncludeQuery = { clientCompanyId: { equals: null } }
  }
  let whereFilter
  if (userFromToken.role === Role.ADMIN) {
    whereFilter = { ...warehousesToIncludeQuery }
  }
  if (userFromToken.role === Role.COWORKER) {
    whereFilter = {
      ...warehousesToIncludeQuery,
      location: {
        some: {
          pallet: {
            some: {
              storageObject: {
                some: { department: { clientCompany: { coworker: { some: { id: userFromToken.id } } } } }
              }
            }
          }
        }
      }
    }
  }
  if (userFromToken.role === Role.CLIENT) {
    whereFilter = {
      ...warehousesToIncludeQuery,
      location: {
        some: {
          pallet: {
            some: {
              storageObject: {
                some: { department: { clients: { some: { id: userFromToken.id } } } }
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
  const order = orderBy === 'desc' ? 'desc' : 'asc'
  const warehouses = await prismaClient.warehouse.findMany({
    skip,
    // take,
    where: whereFilter,
    orderBy: { order }
  })
  const totalCount = await prismaClient.warehouse.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { data: warehouses, currentPage: pagination.page, totalPages }
}

async function findOptionWarehouses(userFromToken: User, clientCompanyId?: string, orderBy?: string) {
  let whereFilter: any = {}

  if (userFromToken.role === Role.ADMIN) {
  } else if (userFromToken.role === Role.COWORKER) {
    whereFilter = {
      location: {
        some: {
          pallet: {
            some: {
              storageObject: {
                some: { department: { clientCompany: { coworker: { some: { id: userFromToken.id } } } } }
              }
            }
          }
        }
      }
    }
  } else if (userFromToken.role === Role.CLIENT) {
    whereFilter = {
      location: {
        some: {
          pallet: {
            some: {
              storageObject: {
                some: { department: { clients: { some: { id: userFromToken.id } } } }
              }
            }
          }
        }
      }
    }
  }

  if (clientCompanyId) {
    whereFilter = {
      ...whereFilter,
      OR: [{ clientCompanyId: clientCompanyId }, { clientCompanyId: null }]
    }
  } else {
    whereFilter = {
      ...whereFilter,
      clientCompanyId: null
    }
  }

  const order = orderBy === 'desc' ? 'desc' : 'asc'
  const warehouses = await prismaClient.warehouse.findMany({
    where: whereFilter,
    orderBy: { name: order }
  })

  const warehousesWithClientCompanyId = warehouses.filter((warehouse) => warehouse.clientCompanyId === clientCompanyId)
  const warehousesWithNullClientCompanyId = warehouses.filter((warehouse) => warehouse.clientCompanyId === null)
  return {
    warehousesWithClientCompanyId,
    warehousesWithNullClientCompanyId
  }
}

async function findWarehouseById(id: string, userFromToken: User) {
  const warehouse = await prismaClient.warehouse.findUnique({ where: { id } })
  if (!warehouse) {
    throw { statusCode: 400, message: 'Warehouse with this id does not exist' }
  }
  if (userFromToken.role === Role.ADMIN) {
    return warehouse
  }
  if (userFromToken.role === Role.COWORKER) {
    const clientCompanyDepartmentsForCoworker = await prismaClient.department.findMany({
      where: { clientCompany: { coworker: { some: { id: userFromToken.id } } } }
    })
    const numberOfObjectsForDepartment = await prismaClient.storageObject.count({
      where: {
        departmentId: { in: clientCompanyDepartmentsForCoworker.map((d) => d.id) }
      }
    })
    if (numberOfObjectsForDepartment) {
      return warehouse
    }
  }
  if (userFromToken.role === Role.CLIENT) {
    const clientsDepartments = await prismaClient.department.findMany({
      where: {
        clientCompany: { department: { some: { clients: { some: { id: userFromToken.id } } } } }
      }
    })
    const objectsInWarehouse = await prismaClient.storageObject.count({
      where: {
        departmentId: {
          in: clientsDepartments.map((c) => c.id)
        }
      }
    })
    if (objectsInWarehouse) {
      return warehouse
    }
  }
}

async function modifyWarehouse(id: string, dataWarehouse: WarehouseType) {
  if (await prismaClient.warehouse.count({ where: { name: dataWarehouse.name, id: { not: id } } })) {
    throw { statusCode: 400, message: 'Warehouse with this name already exists. Please, try a new name!' }
  }
  removeUndefined(dataWarehouse)
  return prismaClient.warehouse.update({
    where: { id },
    data: { ...dataWarehouse }
  })
}

async function deleteWarehouse(warehouseId: string) {
  const numberOfStorageObjectsInWarehouse = await prismaClient.storageObject.count({
    where: {
      pallet: {
        location: {
          warehouseId: warehouseId
        }
      }
    }
  })

  if (numberOfStorageObjectsInWarehouse) {
    throw {
      statusCode: 400,
      message:
        'Warehouse still has objects left. Please, make sure you delete all of them before deleting the warehouse!'
    }
  }

  const numberOfLocations = await prismaClient.location.count({
    where: {
      warehouseId: warehouseId
    }
  })

  if (numberOfLocations > 1) {
    throw {
      statusCode: 400,
      message: 'There are other locations apart from jolly location'
    }
  }

  try {
    await prismaClient.warehouse.delete({ where: { id: warehouseId } })
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not delete warehouse' }
  }
}

type WarehouseType = {
  name: string
  clientCompanyId?: string
  streetName?: string
  postCode?: string
  locality?: string
  province?: string
  country?: string
}

async function createWarehouse(warehouseDetails: WarehouseType) {
  const warehouseNumber = await prismaClient.warehouse.count({ where: { name: warehouseDetails.name } })

  if (warehouseNumber) {
    throw { statusCode: 400, message: 'Warehouse with this name already exists!' }
  }
  if (warehouseDetails.clientCompanyId) {
    const clientCompany = await prismaClient.clientCompany.findUnique({
      where: { id: warehouseDetails.clientCompanyId }
    })
    if (!clientCompany) {
      throw { statusCode: 400, message: 'Client company with this id does not exist!' }
    }
  }
  removeUndefined(warehouseDetails)
  try {
    return await prismaClient.$transaction(async () => {
      const warehouse = await prismaClient.warehouse.create({ data: { ...warehouseDetails } })
      const location = await prismaClient.location.create({
        data: {
          coordinates: SPECIAL_LOCATION_COORDINATES,
          warehouseId: warehouse.id,
          mqEffective: "1",
        }
      })
      const locationNeighbour = await prismaClient.locationNeighbours.create({
        data: {
          positionId1: SPECIAL_LOCATION_COORDINATES,
          positionId2: null,
          positionId3: null,
          free: true,
          priority: 1,
          count: 1,
          warehouseId: warehouse.id,
          name: SPECIAL_LOCATION_COORDINATES,
        }
      })
      await createPallet({ locationId: location.id, locationNeighbourId: locationNeighbour.id, dimension: '1', mqEffective: '1', mqBillable: '2' })
      return warehouse
    })
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not create warehouse' }
  }
}

export { createWarehouse, findAllWarehouses, findOptionWarehouses, findWarehouseById, deleteWarehouse, modifyWarehouse }
