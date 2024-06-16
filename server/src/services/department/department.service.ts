import { Role, User } from '@prisma/client'
import prismaClient from '../../../prisma/client'
import { getCoworkerClientCompaniesIds } from '@/utils'

const includeClientIds = {
  include: {
    clients: {
      select: {
        id: true
      }
    }
  }
}

async function findAllDepartments(
  clientCompanyId: string,
  pagination: {
    page: number
    pageSize: number
  },
  userFromToken: User,
  orderBy?: string
) {
  let whereFilter = {}
  if (Role.ADMIN === userFromToken.role) {
    whereFilter = { clientCompanyId }
  }
  if (Role.COWORKER === userFromToken.role) {
    whereFilter = {
      clientCompanyId,
      clientCompany: {
        coworker: {
          some: {
            id: userFromToken.id
          }
        }
      }
    }
  }
  if (Role.CLIENT === userFromToken.role) {
    whereFilter = {
      clientCompanyId,
      clients: {
        some: { id: userFromToken.id }
      }
    }
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const order = orderBy === 'desc' ? 'desc' : 'asc'
  const departments = await prismaClient.department.findMany({
    skip,
    // take,
    where: whereFilter,
    ...includeClientIds,
    orderBy: { order }
  })
  const totalCount = await prismaClient.department.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: departments }
}

async function findDepartmentById(id: string, userFromToken: User) {
  if (Role.ADMIN === userFromToken.role) {
    return prismaClient.department.findUnique({ where: { id }, ...includeClientIds })
  }
  if (Role.COWORKER === userFromToken.role) {
    const coworkerClientCompanies = await getCoworkerClientCompaniesIds(userFromToken.id)
    return prismaClient.department.findUnique({
      where: {
        id,
        clientCompanyId: {
          in: coworkerClientCompanies
        }
      },
      ...includeClientIds
    })
  }
  if (Role.CLIENT === userFromToken.role) {
    return prismaClient.department.findUnique({
      where: {
        id: id,
        clients: {
          some: { id: userFromToken.id }
        }
      }
    })
  }
}

async function deleteDepartmentById(id: string) {
  const numberOfUsersInDepartment = await prismaClient.user.count({ where: { department: { some: { id } } } })
  const numberOfStorageObjectsInDepartment = await prismaClient.storageObject.count({ where: { departmentId: id } })
  if (numberOfUsersInDepartment || numberOfStorageObjectsInDepartment) {
    throw {
      statusCode: 400,
      message:
        'This department can not be deleted as it still has clients or storage objects. Pleas make sure you delete a department after removing these relations to it.'
    }
  }
  await prismaClient.department.delete({ where: { id } })
}

async function modifyDepartment(id: string, modifiedDepartment: { name?: string }) {
  const department = await prismaClient.department.findUnique({ where: { id } })
  if (!department) {
    throw {
      statusCode: 400,
      message: 'Department with this id does not exists!'
    }
  }
  const departmentsInCompany = await prismaClient.department.findUnique({
    where: { id },
    include: { clientCompany: { include: { department: true } } }
  })
  const filter = departmentsInCompany?.clientCompany.department.filter(
    (d) => d.name === modifiedDepartment.name && d.id !== id
  )
  if (filter?.length) {
    throw {
      statusCode: 400,
      message: `Department with this name already exists in ${departmentsInCompany?.clientCompany.name} client company!`
    }
  }
  return prismaClient.department.update({ where: { id }, data: modifiedDepartment })
}

async function createDepartment(departmentDetails: { name: string; clientCompanyId: string }) {
  if (!departmentDetails.name || !departmentDetails.clientCompanyId) {
    throw { statusCode: 400, message: 'Department id and clientCompany id are required!' }
  }
  const clientCompany = await prismaClient.clientCompany.findUnique({
    where: { id: departmentDetails.clientCompanyId }
  })
  if (!clientCompany) {
    throw {
      statusCode: 400,
      message: 'Client company with this id does not exists!'
    }
  }
  const departmentsInCompany = await prismaClient.clientCompany.findUnique({
    where: { id: departmentDetails.clientCompanyId },
    include: { department: true }
  })
  const filter = departmentsInCompany?.department.filter((d) => d.name === departmentDetails.name)
  if (filter?.length) {
    throw {
      statusCode: 400,
      message: `Department with this name already exists in ${departmentsInCompany?.name} client company!`
    }
  }
  return prismaClient.department.create({ data: departmentDetails })
}

export { findAllDepartments, findDepartmentById, deleteDepartmentById, createDepartment, modifyDepartment }
