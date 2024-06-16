import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import {
  exclude,
  generate24hTime,
  sendEmailToCreatedUser,
  validateUserDataOnCreation,
  validateUserDataOnEditing
} from './user.utils'
import { HARDCODED_PERMANENT_ADMIN_USERNAME, hashPassword, removeUndefined } from '@/utils'
// @ts-expect-error-no-types
import cryptoToken from 'crypto-token'

async function findUserByUsername(username: string) {
  return prismaClient.user.findUnique({ where: { username } })
}

function findUserById(userId: string) {
  return prismaClient.user.findUnique({ where: { id: userId } })
}

function findUserByEmail(email: string) {
  return prismaClient.user.findUnique({ where: { email } })
}

async function createUser(userData: {
  username: string
  email: string
  password: string
  role: string
  departmentIds?: string[]
  clientCompanyIds?: string[]
  companyId?: string
}) {
  if (!userData.password) {
    userData.password = process.env.STANDARD_PASSWORD || 'Password$12'
  }
  await validateUserDataOnCreation(userData)
  const userCreateData: {
    username: string
    email: string
    password: string
    role: Role
    companyId: string
    department?: { connect: { id: string }[] }
    company?: { connect: { id: string }[] }
    isUserActive: boolean
  } = {
    username: userData.username,
    email: userData.email,
    password: await hashPassword(userData.password),
    companyId: userData.companyId ? userData.companyId : 'premiere',
    role: Role[userData.role as Role],
    isUserActive: false
  }

  if (await findUserByEmail(userData.email)) throw { statusCode: 400, message: 'Email already exists!' }

  if (userData.role === Role.CLIENT) {
    userCreateData.isUserActive = true
  }

  if (userData.departmentIds) {
    userCreateData.department = {
      connect: userData.departmentIds.map((id) => ({ id }))
    }
  } else if (userData.clientCompanyIds) {
    userCreateData.company = {
      connect: userData.clientCompanyIds.map((id) => ({ id }))
    }
  }
  if (userData.role === Role.CLIENT) {
    userCreateData.isUserActive = true
  }
  removeUndefined(userCreateData)
  const user = await prismaClient.user.create({
    data: userCreateData
  })

  if (userData.role === Role.ADMIN || userData.role === Role.COWORKER) {
    // Create token and send in email

    const generatedToken = cryptoToken(20)

    const accountConfirmation = await prismaClient.accountConfirmation.create({
      data: {
        userId: user.id,
        token: generatedToken,
        expiryDate: generate24hTime()
      }
    })

    await sendEmailToCreatedUser(user, accountConfirmation.token)
  }

  return exclude(user, ['password'])
}

async function deleteUserById(id: string) {
  const user = await prismaClient.user.findUnique({ where: { id } })
  if (!user) {
    throw { statusCode: 400, message: 'User does not exist!' }
  }
  if (user.username === HARDCODED_PERMANENT_ADMIN_USERNAME) {
    throw { statusCode: 400, message: 'You can not delete this user!' }
  }
  const accountConfirmation = await prismaClient.accountConfirmation.findFirst({
    where: { userId: id }
  })

  if (accountConfirmation) {
    await prismaClient.accountConfirmation.delete({ where: { id: accountConfirmation?.id } })
  }
  await prismaClient.user.delete({ where: { id } })
}

async function findUserByIdByPermission(id: string, userFromToken: User) {
  let user: User | null = null
  if (userFromToken.role === Role.ADMIN) {
    user = await prismaClient.user.findUnique({ where: { id } })
  }
  if (userFromToken.role === Role.COWORKER) {
    const currentCoworkerDepartments = await prismaClient.department.findMany({
      where: { clientCompany: { coworker: { some: { id: userFromToken.id } } } }
    })
    const clientCompanyIds = await prismaClient.clientCompany.findMany({
      where: { coworker: { some: { id: userFromToken.id } } },
      select: { id: true }
    })
    user = await prismaClient.user.findUnique({
      where: {
        id,
        OR: [
          {
            department: {
              some: {
                id: {
                  in: currentCoworkerDepartments.map((d) => d.id)
                }
              }
            }
          },
          {
            company: {
              some: {
                id: { in: clientCompanyIds.map((c) => c.id) }
              }
            }
          }
        ]
      }
    })
  }
  if (userFromToken.role === Role.CLIENT) {
    const currentUserDepartments = await prismaClient.department.findMany({
      where: { clients: { some: { id: { equals: userFromToken.id } } } }
    })
    const clientCompanyOfCurrentUser = await prismaClient.clientCompany.findFirst({
      where: { department: { some: { clients: { some: { id: { equals: userFromToken.id } } } } } }
    })
    user = await prismaClient.user.findUnique({
      where: {
        id,
        OR: [
          {
            department: {
              some: {
                id: { in: currentUserDepartments.map((d) => d.id) }
              }
            }
          },
          {
            company: {
              some: { id: { equals: clientCompanyOfCurrentUser?.id } }
            }
          }
        ]
      }
    })
  }
  if (user) {
    return exclude(user, ['password'])
  }
}

async function findAllUsersByPermission(
  userFromToken: User,
  pagination: {
    page: number
    pageSize: number
  },
  clientCompanyId?: string,
  orderBy?: string
) {
  let whereFilter
  if (userFromToken.role === Role.ADMIN) {
    const userQuery = clientCompanyId
      ? {
          role: Role.CLIENT,
          companyId: clientCompanyId
        }
      : { role: { not: Role.CLIENT } }
    whereFilter = { ...userQuery, id: { not: userFromToken.id } }
  }
  if (userFromToken.role === Role.COWORKER) {
    if (!clientCompanyId) {
      throw { statusCode: 400, message: 'Client companyId is required!' }
    }
    // const coworkerDepartmentIds = await findAllCoworkerDepartmentIds(clientCompanyId, userFromToken.id)
    // whereFilter = {
    //   id: { not: userFromToken.id },
    //   companyId: clientCompanyId
    // }
  }
  if (userFromToken.role === Role.CLIENT) {
    if (!clientCompanyId) {
      throw { statusCode: 400, message: 'Client companyId is required!' }
    }
    // const clientsDepartmentIds = await findAllClientDepartmentIds(clientCompanyId, userFromToken.id)
    // whereFilter = {id: { not: userFromToken.id }, companyId: clientCompanyId };
  }
  pagination.page = pagination.page < 0 ? 1 : pagination.page
  const skip = (pagination.page - 1) * pagination.pageSize
  const take = pagination.pageSize > 50 ? 10 : pagination.pageSize
  const order = orderBy === 'desc' ? 'desc' : 'asc'
  const users = await prismaClient.user.findMany({
    skip,
    // take,
    where: whereFilter,
    include: { company: { select: { name: true, id: true } }, department: true },
    orderBy: { order }
  })
  const totalCount = await prismaClient.user.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  const allUsers = users?.map((u) => {
    const user = {
      ...u,
      company: u.company.map((company) => ({
        label: company.name,
        value: company.id
      })),
      department: u.department.map((department) => ({
        label: department.name,
        value: department.id
      }))
    }
    return exclude(user, ['password'])
  })
  return { totalPages, currentPage: pagination.page, data: allUsers }
}

async function resetPassword(id: string) {
  const defaultPassword = 'password'
  await prismaClient.user.update({
    where: { id },
    data: {
      password: await hashPassword(defaultPassword)
    }
  })
}

async function modifyUser(
  id: string,
  modifiedUser: {
    username?: string
    email?: string
    password?: string
    role?: string
    departmentIds?: string[]
    clientCompanyIds?: string[]
  }
) {
  await validateUserDataOnEditing(id, modifiedUser)
  //Nese modifikon email dhe emaili ekziston nga nje user tjeter atehere kthe error 400 me mesazh 'Email already exists!'
  if (modifiedUser.email) {
    const user = await prismaClient.user.findUnique({ where: { email: modifiedUser.email } })
    if (user && user.id !== id) {
      throw { statusCode: 400, message: 'Email already exists!' }
    }
  }
  const userUpdateData: {
    username?: string
    email?: string
    role?: Role
    department?: { set: []; connect: { id: string }[] }
    company?: { set: []; connect: { id: string }[] }
    password?: string
  } = {
    username: modifiedUser.username,
    email: modifiedUser.email,
    role: Role[modifiedUser.role as Role]
  }

  if (modifiedUser.password) {
    userUpdateData.password = await hashPassword(modifiedUser.password)
  }
  if (modifiedUser.departmentIds) {
    userUpdateData.department = {
      set: [],
      connect: modifiedUser.departmentIds.map((id) => ({ id }))
    }
  } else if (modifiedUser.clientCompanyIds) {
    userUpdateData.company = {
      set: [],
      connect: modifiedUser.clientCompanyIds.map((id) => ({ id }))
    }
  }
  const userToBeModified = await prismaClient.user.findUnique({ where: { id } })
  if (Role[modifiedUser.role as Role] === Role.ADMIN && userToBeModified?.role === Role.COWORKER) {
    await prismaClient.user.update({ where: { id: userToBeModified.id }, data: { company: { set: [] } } })
  }
  removeUndefined(userUpdateData)
  const user = await prismaClient.user.update({
    where: { id },
    data: userUpdateData
  })
  return exclude(user, ['password'])
}

export {
  createUser,
  deleteUserById,
  findUserByEmail,
  findUserById,
  findAllUsersByPermission,
  findUserByUsername,
  findUserByIdByPermission,
  resetPassword,
  modifyUser
}
