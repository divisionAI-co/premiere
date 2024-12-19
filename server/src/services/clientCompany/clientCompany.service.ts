import prismaClient from '../../../prisma/client'
import { Prisma, Role, User } from '@prisma/client'
import { removeUndefined } from '@/utils'

async function createClientCompany(clientCompanyDetails: { name: string; code: string; gucciShowroom: number }) {
  try {
    return await prismaClient.clientCompany.create({ data: clientCompanyDetails })
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Name and code should be unique' }
  }
}

async function findAllClientCompanies(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  orderBy?: string
) {
  let whereFilter = {}
  if (userFromToken.role === Role.ADMIN) {
    whereFilter = {}
  }
  if (userFromToken.role === Role.COWORKER) {
    whereFilter = { coworker: { some: { id: userFromToken.id } } }
  }
  if (userFromToken.role === Role.CLIENT) {
    whereFilter = { department: { some: { clients: { some: { id: userFromToken.id } } } } }
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const order = orderBy === 'desc' ? 'desc' : 'asc'
  const clientCompanies = await prismaClient.clientCompany.findMany({
    skip,
    // take,
    where: whereFilter,
    orderBy: { order }
  })
  const totalCount = await prismaClient.clientCompany.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: clientCompanies }
}

async function findClientCompanyById(id: string, userFromToken: User) {
  if (userFromToken.role === Role.ADMIN) {
    return prismaClient.clientCompany.findUnique({ where: { id } })
  }
  if (userFromToken.role === Role.COWORKER) {
    return prismaClient.clientCompany.findUnique({ where: { id, coworker: { some: { id: userFromToken.id } } } })
  }
  if (userFromToken.role === Role.CLIENT) {
    return prismaClient.clientCompany.findUnique({
      where: { id, department: { some: { clients: { some: { id: userFromToken.id } } } } }
    })
  }
}

async function deleteClientCompany(id: string) {
  const departmentsCount = await prismaClient.department.count({ where: { clientCompanyId: id } })
  if (departmentsCount) {
    throw {
      statusCode: 400,
      message: 'Can not delete client company which has departments in it. Please, delete all departments first.'
    }
  }
  await prismaClient.clientCompany.delete({ where: { id } })
}

async function modifyClientCompany(
  id: string,
  modifiedClientCompany: { name?: string; code?: string; gucciShowroom?: number }
) {
  removeUndefined(modifiedClientCompany)
  try {
    return await prismaClient.clientCompany.update({ where: { id }, data: modifiedClientCompany })
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not modify Client Company.' }
  }
}

type LocationData = {
  totalMqEffective: number
  usedMqEffective: number
}

type StorageObjectFirstReport = {
  id: string
  departmentName: string
  cdc: string | null
  entryDate: Date
  palletId: string
  palletCode: string
  palletMqEffective: number
  locationId: string
  coordinates: string | null
  type: string
  monthlyCost: number | null
  locationCdc: string | null
  locationMqEffective: number
  palletMqBillable: number
  warehouseId: string
  warehouseName: string
  storageObjectType: string
  quantity: number
  locationFreeSpace?: number
}

type StorageObjectSecondReport = {
  id: string
  departmentName: string
  cdc: string | null
  entryDate: Date
  palletId: string
  palletCode: string
  palletMqEffective: number
  locationId: string
  coordinates: string | null
  type: string
  monthlyCost: number | null
  locationCdc: string | null
  locationMqEffective: number
  palletMqBillable: number
  warehouseId: string
  warehouseName: string
  storageObjectType: string
  quantity: number
  society: string
}

async function getClientCompanyReport(payload: { companyId?: string; startDate?: string; endDate?: string }) {
  removeUndefined(payload)
  try {
    const startDate = payload.startDate ? new Date(payload.startDate).toISOString() : null
    const endDate = payload.endDate ? new Date(payload.endDate).toISOString() : null

    const dataToReturn = await prismaClient.$queryRaw<StorageObjectFirstReport[]>`
      SELECT DISTINCT ON (p.id)
        so.id, 
        d.name AS "departmentName", 
        so.cdc, 
        so."entryDate" AS "entryDate", 
        p.id AS "palletId", 
        p.code AS "palletCode", 
        p."mqEffective" AS "palletMqEffective",
        p."mqBillable" AS "palletMqBillable",  
        l.id AS "locationId", 
        l.coordinates, 
        l.type, 
        l."monthlyCost" AS "monthlyCost", 
        l.cdc AS "locationCdc", 
        l."mqEffective" AS "locationMqEffective", 
        l."mqBillable" AS "locationMqBillable", 
        w.id AS "warehouseId", 
        w.name AS "warehouseName", 
        sot.name AS "storageObjectType", 
        so.quantity
      FROM StorageObjectsView so
      INNER JOIN PalletsView p ON so."palletId" = p.id
      INNER JOIN LocationsView l ON p."locationId" = l.id
      INNER JOIN WarehouseView w ON l."warehouseId" = w.id
      INNER JOIN DepartmentsView d ON so."departmentId" = d.id
      INNER JOIN StorageObjectTypesView sot ON so."storageObjectTypeId" = sot.id
      WHERE so."company" = ${payload.companyId}
      AND l.type = 'Area Libera a forfait'
      AND so.sys_period && tstzrange(${startDate}::timestamptz, ${endDate}::timestamptz, '[]')
      `

    const locationMap: Record<string, LocationData> = {}

    dataToReturn.map((item) => {
      const locationId = item?.locationId
      const palletMqEffective = item?.palletMqEffective

      if (locationId) {
        if (!locationMap[locationId]) {
          locationMap[locationId] = {
            totalMqEffective: Number(item?.locationMqEffective) ?? 0,
            usedMqEffective: 0
          }
        }

        locationMap[locationId].usedMqEffective += Number(palletMqEffective)
      }
    })

    dataToReturn.map((item) => {
      const locationId = item?.locationId
      if (locationId) {
        const freeSpace = Math.max(
          locationMap[locationId].totalMqEffective - locationMap[locationId].usedMqEffective,
          0
        )
        item.locationFreeSpace = freeSpace
      }
    })

    return dataToReturn
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not found reports.' }
  }
}

async function getClientCompanyReportSecond(payload: { companyId?: string; startDate?: string; endDate?: string }) {
  removeUndefined(payload)
  try {
    const startDate = payload.startDate ? new Date(payload.startDate).toISOString() : null
    const endDate = payload.endDate ? new Date(payload.endDate).toISOString() : null

    const dataToReturn = await prismaClient.$queryRaw<StorageObjectSecondReport[]>`
      SELECT DISTINCT ON (p.id)
        so.id, 
        d.name AS "departmentName", 
        so.cdc, 
        so."entryDate" AS "entryDate", 
        p.id AS "palletId", 
        p.code AS "palletCode", 
        p."mqEffective" AS "palletMqEffective",
        p."mqBillable" AS "palletMqBillable",  
        l.id AS "locationId", 
        l.coordinates, 
        l.type, 
        l."monthlyCost" AS "monthlyCost", 
        l.cdc AS "locationCdc", 
        l."mqEffective" AS "locationMqEffective", 
        l."mqBillable" AS "locationMqBillable", 
        w.id AS "warehouseId", 
        w.name AS "warehouseName", 
        sot.name AS "storageObjectType", 
        so.quantity,
        so.society AS "society"
 	    FROM StorageObjectsView so   
      INNER JOIN PalletsView p ON so."palletId" = p.id
      INNER JOIN LocationsView l ON p."locationId" = l.id
      INNER JOIN WarehouseView w ON l."warehouseId" = w.id
      INNER JOIN DepartmentsView d ON so."departmentId" = d.id
      INNER JOIN StorageObjectTypesView sot ON so."storageObjectTypeId" = sot.id
      WHERE so."company" = ${payload.companyId}
      AND (l."type" = 'Area organizzata' OR l."type" = 'Area Libera comune')
      AND so.sys_period && tstzrange(${startDate}::timestamptz, ${endDate}::timestamptz, '[]')

      UNION ALL 

      SELECT DISTINCT ON (p.id)
        so.id, 
        d.name AS "departmentName", 
        so.cdc, 
        so."entryDate" AS "entryDate", 
        p.id AS "palletId", 
        p.code AS "palletCode", 
        p."mqEffective" AS "palletMqEffective",
        p."mqBillable" AS "palletMqBillable",  
        l.id AS "locationId", 
        l.coordinates, 
        l.type, 
        l."monthlyCost" AS "monthlyCost", 
        l.cdc AS "locationCdc", 
        l."mqEffective" AS "locationMqEffective", 
        l."mqBillable" AS "locationMqBillable", 
        w.id AS "warehouseId", 
        w.name AS "warehouseName", 
        sot.name AS "storageObjectType", 
        so.quantity,
        so.society AS "society"
      FROM "StorageObject" so
      INNER JOIN "Pallet" p ON so."palletId" = p.id
      INNER JOIN "Location" l ON p."locationId" = l.id
      INNER JOIN "Warehouse" w ON l."warehouseId" = w.id
      INNER JOIN "Department" d ON so."departmentId" = d.id
      INNER JOIN "StorageObjectType" sot ON so."storageObjectTypeId" = sot.id
      WHERE so."company" = ${payload.companyId}
      AND l.type = 'Area Libera a forfait'
      AND so.sys_period && tstzrange(${startDate}::timestamptz, ${endDate}::timestamptz, '[]')
      `
    return dataToReturn
  } catch (error) {
    console.error(error)
    throw { statusCode: 400, message: 'Could not found reports.' }
  }
}

export {
  createClientCompany,
  findAllClientCompanies,
  findClientCompanyById,
  deleteClientCompany,
  modifyClientCompany,
  getClientCompanyReport,
  getClientCompanyReportSecond
}
