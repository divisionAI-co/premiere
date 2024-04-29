import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'

export async function search(
  userFromToken: User,
  searchDetails: {
    clientCompanyId?: string[] | string
    departmentId?: string[] | string
    warehouseId?: string[] | string
    name?: string
    flag?: boolean
  },
  pagination: {
    page: number
    pageSize: number
  }
) {
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  let clientCompanyQuery = {}
  if (searchDetails.clientCompanyId) {
    const clientCompanyEquality = Array.isArray(searchDetails.clientCompanyId)
      ? { clientCompanyId: { in: searchDetails.clientCompanyId } }
      : { clientCompanyId: searchDetails.clientCompanyId }
    clientCompanyQuery = { storageObject: { some: { department: { ...clientCompanyEquality } } } }
  }
  let departmentQuery = {}
  if (searchDetails.departmentId) {
    const departmentEquality = Array.isArray(searchDetails.departmentId)
      ? { departmentId: { in: searchDetails.departmentId } }
      : { departmentId: searchDetails.departmentId }
    departmentQuery = { storageObject: { some: { ...departmentEquality } } }
  }
  let warehouseQuery = {}
  if (searchDetails.warehouseId) {
    const warehouseEquality = Array.isArray(searchDetails.warehouseId)
      ? { warehouseId: { in: searchDetails.warehouseId } }
      : { warehouseId: searchDetails.warehouseId }
    warehouseQuery = { storageObject: { some: { pallet: { location: { ...warehouseEquality } } } } }
  }
  let nameQuery = {}
  if (searchDetails.name) {
    nameQuery = {
      OR: [
        { name: { contains: searchDetails.name, mode: 'insensitive' } },
        { storageObject: { some: { name: { contains: searchDetails.name, mode: 'insensitive' } } } }
      ]
    }
  }
  let flagQuery = {}
  if (searchDetails.flag !== undefined) {
    flagQuery = {
      storageObject: { some: { flag: searchDetails.flag } }
    }
  }
  let permissionConstraint = {}
  if (userFromToken.role === Role.COWORKER) {
    permissionConstraint = {
      storageObject: { some: { department: { clientCompany: { coworker: { some: { id: userFromToken.id } } } } } }
    }
  } else if (userFromToken.role === Role.CLIENT) {
    const departments = await prismaClient.clientCompany
      .findFirst({
        where: { department: { some: { clients: { some: { id: userFromToken.id } } } } }
      })
      .department()
    permissionConstraint = {
      storageObject: { some: { department: { in: departments } } }
    }
  }
  const whereFilter = {
    AND: [
      { ...clientCompanyQuery },
      { ...departmentQuery },
      { ...warehouseQuery },
      { ...nameQuery },
      { ...permissionConstraint },
      { ...flagQuery }
    ]
  }
  const storageObjectTypes = await prismaClient.storageObjectType.findMany({
    skip,
    take,
    where: whereFilter,
    include: { storageObject: true }
  })
  const totalCount = await prismaClient.storageObjectType.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: storageObjectTypes }
}
