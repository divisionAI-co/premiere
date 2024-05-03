import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'

import { categorizeByTypes } from '@/utils'

export async function search(
  userFromToken: User,
  searchDetails: {
    clientCompanyId?: string[] | string
    departmentId?: string[] | string
    warehouseId?: string[] | string
    name?: string
    flag?: string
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
    clientCompanyQuery = { department: { ...clientCompanyEquality } }
  }
  let departmentQuery = {}
  if (searchDetails.departmentId) {
    departmentQuery = Array.isArray(searchDetails.departmentId)
      ? { departmentId: { in: searchDetails.departmentId } }
      : { departmentId: searchDetails.departmentId }
  }
  let warehouseQuery = {}
  if (searchDetails.warehouseId) {
    const warehouseEquality = Array.isArray(searchDetails.warehouseId)
      ? { warehouseId: { in: searchDetails.warehouseId } }
      : { warehouseId: searchDetails.warehouseId }
    warehouseQuery = { pallet: { location: { ...warehouseEquality } } }
  }
  let nameQuery = {}
  if (searchDetails.name) {
    nameQuery = {
      OR: [
        { storageObjectType: { name: { contains: searchDetails.name, mode: 'insensitive' } } },
        { name: { contains: searchDetails.name, mode: 'insensitive' } }
      ]
    }
  }
  let flagQuery = {}
  if (searchDetails.flag !== undefined) {
    flagQuery = Array.isArray(searchDetails.flag)
      ? {
          OR: searchDetails.flag.map((value) => ({
            flag: value === 'true' // Convert string to boolean
          }))
        }
      : {
          flag: searchDetails.flag === 'true' // Convert string to boolean
        }

    // flagQuery = {
    //   flag: JSON.parse(searchDetails.flag)
    // }
  }
  let permissionConstraint = {}
  if (userFromToken.role === Role.COWORKER) {
    permissionConstraint = {
      department: {
        clientCompany: {
          coworker: { some: { id: { equals: userFromToken.id } } }
        }
      }
    }
  } else if (userFromToken.role === Role.CLIENT) {
    permissionConstraint = {
      department: {
        clients: { some: { id: { equals: userFromToken.id } } }
      }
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
  const storageObjects = await prismaClient.storageObject.findMany({
    skip,
    take,
    where: whereFilter,
    include: {
      storageObjectType: true,
      department: {
        select: {
          name: true,
          clientCompany: {
            select: {
              name: true
            }
          }
        }
      },
      pallet: {
        select: {
          code: true,
          location: {
            select: {
              coordinates: true,
              warehouse: {
                select: {
                  name: true
                }
              }
            }
          }
        }
      }
    }
  })

  const totalCount = await prismaClient.storageObject.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: categorizeByTypes(storageObjects) }
}
