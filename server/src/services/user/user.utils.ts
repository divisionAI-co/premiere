import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import { HARDCODED_PERMANENT_ADMIN_USERNAME } from '@/utils'
import isEmail from 'validator/lib/isEmail'
import isStrongPassword from 'validator/lib/isStrongPassword'
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD
  },
  tls: {
    rejectUnauthorized: false
  },
  debug: true
});

// Verify the connection configuration
transporter.verify(function(error, success) {
  if (error) {
    console.error('Email transporter verification failed:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

const getdefaultMailOptions = (token: string) => {
  if (!process.env.EMAIL) {
    throw new Error('EMAIL environment variable is not set');
  }
  return {
    from: {
      name: 'Premiere System',
      address: process.env.EMAIL
    },
    subject: 'Your premiere account has been created',
    text: `Your account to log in on premiere's site has been created. You have 24 hours to activate your account at ${process.env.FRONTEND_URL}/activateAccount/${token}`
  }
}

export async function validateUserDataOnCreation(userData: {
  username: string
  email: string
  password: string
  role: string
  departmentIds?: string[]
  clientCompanyIds?: string[]
}) {
  if (!userData.email) {
    throw { statusCode: 400, message: 'Email is required' }
  }
  if (!userData.password) {
    throw { statusCode: 400, message: 'Password is required' }
  }
  validateEmail(userData.email)
  validatePassword(userData.password)
  const usernameCount = await prismaClient.user.count({ where: { username: userData.username } })
  if (usernameCount) {
    throw { statusCode: 400, message: 'Username already exists!' }
  }
  if (!Role[userData.role as Role]) {
    throw { statusCode: 400, message: 'Not a valid role!' }
  }
  if (userData.role !== Role.COWORKER && userData.clientCompanyIds) {
    userData.clientCompanyIds = []
    //     throw { statusCode: 400, message: 'Only coworker are related to client companies.'}
  }
  if (userData.role !== Role.CLIENT && userData.departmentIds) {
    throw { statusCode: 400, message: 'Only clients are related to departments.' }
  }
  if (userData.role === Role.CLIENT && !userData.departmentIds) {
    throw { statusCode: 400, message: 'Clients need to be related to at least one department.' }
  }
  if (userData.role === Role.COWORKER && !userData.clientCompanyIds) {
    throw { statusCode: 400, message: 'Coworkers need to be related to at least one client company.' }
  }
  if (userData.role === Role.CLIENT && userData.departmentIds) {
    const clientCompaniesOfDepartments = await prismaClient.department.findMany({
      where: { id: { in: userData.departmentIds } },
      select: { clientCompanyId: true }
    })

    // if (new Set(clientCompaniesOfDepartments).size > 1) {
    //       throw { statusCode: 400, message:
    //     'Client can not be part of departments of different companies! Please include departments of the same client company.'
    //   }
    // }
    await validateDepartmentIds(userData.departmentIds)
  }
  if (userData.role === Role.COWORKER && userData.clientCompanyIds) {
    await validateClientCompaniesIds(userData.clientCompanyIds)
  }
}

export async function validateUserDataOnEditing(
  id: string,
  userData: {
    username?: string
    email?: string
    role?: string
    departmentIds?: string[]
    clientCompanyIds?: string[],
    password?: string,
  }
) {
  if(userData.password) validatePassword(userData.password)
  const user = await prismaClient.user.findUnique({ where: { id } })
  if (!user) {
    throw { statusCode: 400, message: 'User with this id does not exist!' }
  }
  if (user.username === HARDCODED_PERMANENT_ADMIN_USERNAME) {
    throw { statusCode: 400, message: 'You can not edit this user!' }
  }
  if (userData.email) {
    validateEmail(userData.email)
  }
  if (userData.username) {
    const usernameCount = await prismaClient.user.count({
      where: {
        username: userData.username,
        id: { not: { equals: user.id } }
      }
    })
    if (usernameCount) {
      throw { statusCode: 400, message: 'Username already exists!' }
    }
  }
  if (userData.role) {
    if (!Role[userData.role as Role]) {
      throw { statusCode: 400, message: 'Not a valid role!' }
    }
    if (!isRoleTransitionAllowed(user.role, Role[userData.role as Role])) {
      throw {
        statusCode: 400,
        message:
          'Can not modify role of this user. Please, make sure only coworker and admins change roles to one another.'
      }
    }
  }
  if (
    userData.clientCompanyIds &&
    user.role !== Role.COWORKER &&
    userData.role &&
    Role[userData.role as Role] !== Role.COWORKER
  ) {
    //     throw { statusCode: 400, message: 'Only coworker are related to client companies.'}
    userData.clientCompanyIds = []
  }
  if (userData.departmentIds && user.role !== Role.CLIENT) {
    throw { statusCode: 400, message: 'Only clients are related to departments.' }
  }
  if (userData.departmentIds && user.role === Role.CLIENT) {
    const clientCompaniesOfDepartments = await prismaClient.department.findMany({
      where: { id: { in: userData.departmentIds } },
      select: { clientCompanyId: true }
    })
    // if (new Set(clientCompaniesOfDepartments).size > 1) {
    //       throw { statusCode: 400, message:
    //     'Client can not be part of departments of different companies! Please include departments of the same client company.'
    //   }
    // }
    await validateDepartmentIds(userData.departmentIds)
  }
  if (userData.clientCompanyIds && user.role == Role.COWORKER) {
    await validateClientCompaniesIds(userData.clientCompanyIds)
  }
}

async function validateDepartmentIds(departmentIds: string[]) {
  const foundDepartmentIds = (await prismaClient.department.findMany({ where: { id: { in: departmentIds } } })).map(
    (d) => d.id
  )
  const notFoundIds = departmentIds.filter((d) => !foundDepartmentIds.includes(d))
  if (notFoundIds.length) {
    throw {
      statusCode: 400,
      message: `Department ids: ${notFoundIds.join(', ')} are not found. Please, make sure to include valid ids!`
    }
  }
}

async function validateClientCompaniesIds(clientCompanyIds: string[]) {
  const foundClientCompanyIds = (
    await prismaClient.clientCompany.findMany({ where: { id: { in: clientCompanyIds } } })
  ).map((c) => c.id)
  const notFoundIds = clientCompanyIds.filter((c) => !foundClientCompanyIds.includes(c))
  if (notFoundIds.length) {
    throw {
      statusCode: 400,
      message: `Client Company ids: ${notFoundIds.join(', ')} are not found. Please, make sure to include valid ids!`
    }
  }
}

function isRoleTransitionAllowed(currentRole: Role, newRole: Role) {
  const allowedTransitions: { [key: string]: Role[] } = {
    ADMIN_TO_COWORKER: [Role.ADMIN, Role.COWORKER],
    COWORKER_TO_ADMIN: [Role.COWORKER, Role.ADMIN],
    ADMIN_TO_ADMIN: [Role.ADMIN, Role.ADMIN],
    COWORKER_TO_COWORKER: [Role.COWORKER, Role.COWORKER],
    CLIENT_TO_CLIENT: [Role.CLIENT, Role.CLIENT]
  }
  const allowedTransition = allowedTransitions[currentRole.toString() + '_TO_' + newRole.toString()]
  if (!allowedTransition) {
    return false
  }
  return allowedTransition.includes(currentRole)
}

function validateEmail(email: string) {
  if (!isEmail(email)) {
    throw { statusCode: 400, message: 'Invalid email address' }
  }
}

export function validatePassword(password: string) {
  if (!isStrongPassword(password)) {
    throw {
      statusCode: 400,
      message:
        'Invalid password. Please make sure your password is at least 8 characters long, includes at least a lower case character, an upper case one, a symbol and a number!'
    }
  }
}

export function exclude(user: User, keys: string[]) {
  return Object.fromEntries(Object.entries(user).filter(([key]) => !keys.includes(key)))
}

export async function findAllCoworkerDepartmentIds(clientCompanyId: string, coworkerId: string) {
  return (
    await prismaClient.department.findMany({
      where: {
        clientCompanyId,
        clientCompany: {
          coworker: {
            some: {
              id: coworkerId
            }
          }
        }
      },
      select: { id: true }
    })
  ).map((d) => d.id)
}

export async function findAllClientDepartmentIds(clientCompanyId: string, clientId: string) {
  return (
    await prismaClient.department.findMany({
      where: {
        clientCompanyId,
        clients: {
          some: { id: clientId }
        }
      },
      select: { id: true }
    })
  ).map((d) => d.id)
}

export const generate24hTime = () => {
  const expiry = new Date(new Date().getTime() + 24 * 60 * 60 * 1000)

  return expiry
}

export async function sendEmailToCreatedUser(user: User, token: string) {
  try {
    console.log('Attempting to send email with config:', {
      to: user.email,
      from: process.env.EMAIL,
      service: 'gmail'
    });
    await transporter.sendMail({ ...getdefaultMailOptions(token), to: user.email! })
    console.log('Email sent successfully to:', user.email)
  } catch (error) {
    console.error('Error sending email to user with email:', user.email, '\nError details:', error)
  }
}
