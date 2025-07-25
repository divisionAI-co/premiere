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

// Password blacklist - common passwords to prevent
const PASSWORD_BLACKLIST = [
  // Common passwords
  'password', 'password123', 'password1', 'password12', 'password2023', 'password2024',
  'welcome', 'welcome123', 'welcome1', 'welcome12',
  'bienvenue', 'bienvenue123', 
  'admin', 'admin123', 'administrator', 'administrator123',
  'user', 'user123', 'test', 'test123',
  'qwerty', 'qwerty123', 'qwertyuiop',
  'azerty', 'azerty123',
  '123456', '12345678', '1234567890', '123456789',
  'abc123', '123abc',
  'letmein', 'letmein123',
  'monkey', 'dragon', 'sunshine', 'football', 'baseball',
  'superman', 'batman', 'spiderman',
  'michael', 'jordan', 'princess', 'charlie',
  'master', 'shadow', 'mustang',
  // Company/system related
  'premiere', 'premiere123', 'premiere1',
  'company', 'company123',
  'system', 'system123',
  // Variations
  'passw0rd', 'p@ssword', 'p@ssw0rd',
  'welc0me', 'w3lcome',
  'adm1n', '@dmin',
  // Keyboard patterns
  'asdfgh', 'zxcvbn', 'fghijk',
  '147258', '258369', '369258',
  // Common dates
  '20232023', '20242024', '12345', '54321'
];

export function validatePassword(password: string) {
  const errors: string[] = [];

  // Minimum length check
  if (password.length < 12) {
    errors.push('Password must be at least 12 characters long');
  }

  // Uppercase check
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must include at least one uppercase letter');
  }

  // Lowercase check
  if (!/[a-z]/.test(password)) {
    errors.push('Password must include at least one lowercase letter');
  }

  // Digit check
  if (!/\d/.test(password)) {
    errors.push('Password must include at least one digit');
  }

  // Special character check
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)) {
    errors.push('Password must include at least one special character');
  }

  // Blacklist check
  const passwordLower = password.toLowerCase();
  if (PASSWORD_BLACKLIST.some(blacklisted => passwordLower.includes(blacklisted))) {
    errors.push('Password contains forbidden words. Please choose a different password');
  }

  if (errors.length > 0) {
    throw {
      statusCode: 400,
      message: `Invalid password: ${errors.join(', ')}`
    };
  }
}

// Function to check password history
export async function validatePasswordHistory(userId: string, newPassword: string) {
  const passwordHistories = await prismaClient.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 8 // Check last 8 passwords
  });

  // Hash the new password to compare with stored hashes
  const { hashPassword } = await import('@/utils');
  const hashedNewPassword = await hashPassword(newPassword);

  // Check if the new password matches any of the last 8 passwords
  for (const history of passwordHistories) {
    // In a real implementation, you'd use bcrypt.compare
    // For now, we'll assume the passwords are hashed the same way
    const bcrypt = require('bcrypt');
    const isSamePassword = await bcrypt.compare(newPassword, history.password);
    if (isSamePassword) {
      throw {
        statusCode: 400,
        message: 'You cannot reuse one of your last 8 passwords. Please choose a different password.'
      };
    }
  }
}

// Function to add password to history
export async function addPasswordToHistory(userId: string, hashedPassword: string) {
  // Add new password to history
  await prismaClient.passwordHistory.create({
    data: {
      userId,
      password: hashedPassword
    }
  });

  // Keep only the last 8 passwords
  const passwordHistories = await prismaClient.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    skip: 8 // Skip the first 8 (most recent)
  });

  if (passwordHistories.length > 0) {
    await prismaClient.passwordHistory.deleteMany({
      where: {
        id: {
          in: passwordHistories.map(p => p.id)
        }
      }
    });
  }
}

// Function to handle failed login attempts
export async function handleFailedLogin(userId: string) {
  const user = await prismaClient.user.findUnique({
    where: { id: userId }
  });

  if (!user) return;

  const failedAttempts = user.failedLoginAttempts + 1;
  const updateData: any = {
    failedLoginAttempts: failedAttempts
  };

  // Lock account after 5 failed attempts for 30 minutes
  if (failedAttempts >= 5) {
    const lockoutTime = new Date();
    lockoutTime.setMinutes(lockoutTime.getMinutes() + 30);
    updateData.lockedUntil = lockoutTime;
  }

  await prismaClient.user.update({
    where: { id: userId },
    data: updateData
  });
}

// Function to check if account is locked
export async function isAccountLocked(userId: string): Promise<boolean> {
  const user = await prismaClient.user.findUnique({
    where: { id: userId },
    select: { lockedUntil: true, failedLoginAttempts: true }
  });

  if (!user || !user.lockedUntil) return false;

  const now = new Date();
  
  // Debug logging
  console.log('=== ACCOUNT LOCK DEBUG ===');
  console.log('User ID:', userId);
  console.log('Current time (now):', now.toISOString());
  console.log('Locked until:', user.lockedUntil.toISOString());
  console.log('Now > lockedUntil?', now > user.lockedUntil);
  console.log('Failed attempts:', user.failedLoginAttempts);
  
  if (user.lockedUntil > now) {
    console.log('Account is still locked');
    return true;
  }

  console.log('Lockout period expired - unlocking account');
  // If lockout period has expired, reset the failed attempts
  await prismaClient.user.update({
    where: { id: userId },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null
    }
  });

  console.log('Account unlocked successfully');
  return false;
}

// Function to reset failed login attempts on successful login
export async function resetFailedLoginAttempts(userId: string) {
  await prismaClient.user.update({
    where: { id: userId },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null
    }
  });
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
