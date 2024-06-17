import prismaClient from '../../../prisma/client'
import { Role, User } from '@prisma/client'
import { getBase64FilesInStorageForEntity } from '@/utils'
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
        { storageObjectType: { eanCode: { contains: searchDetails.name, mode: 'insensitive' } } }, // tipo id
        { storageObjectType: { name: { contains: searchDetails.name, mode: 'insensitive' } } }, // tipo nome
        { name: { contains: searchDetails.name, mode: 'insensitive' } }, // instanza id
        { pallet: { code: { contains: searchDetails.name, mode: 'insensitive' } } }, // bancale id    
        { storageObjectType: { description: { contains: searchDetails.name, mode: 'insensitive' } } } // tipo descrizione
      ]
    }
  }
  let flagQuery = {}
  if (searchDetails.flag !== undefined) {
    if(Array.isArray(searchDetails.flag)){
      if( searchDetails.flag.length < 2 && searchDetails.flag[0] === 'true')
        flagQuery = {flag: true}
      else if( searchDetails.flag.length < 2 && searchDetails.flag[0] === 'false')
        flagQuery = {flag: false}
    }
    else{
      flagQuery = {flag: searchDetails.flag === 'true'}
    }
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
  const storageObjectTypes = await prismaClient.storageObjectType.findMany({
    skip,
    take,
    where: { ...whereFilter },
    include: {
      storageObject: { 
        where: { ...whereFilter },
        include: {
          storageObjectType:{
            include:{
              file: true
            }
          },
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
      },
    },
    orderBy: { name: 'asc' }
  });

  // const so = await prismaClient.storageObject.findMany({
  //   skip,
  //   take,
  //   where: whereFilter,
  //   include: {
  //     storageObjectType:{
  //       include:{
  //         file: true
  //       }
  //     },
  //     department: {
  //       select: {
  //         name: true,
  //         clientCompany: {
  //           select: {
  //             name: true
  //           }
  //         }
  //       }
  //     },
  //     pallet: {
  //       select: {
  //         code: true,
  //         location: {
  //           select: {
  //             coordinates: true,
  //             warehouse: {
  //               select: {
  //                 name: true
  //               }
  //             }
  //           }
  //         }
  //       }
  //     }
  //   },
  //   orderBy: { storageObjectTypeId: 'asc' }
  // })
  let storageObjects: any = [];
  storageObjectTypes.forEach(element => {
    element.storageObject.forEach(el => {
      storageObjects.push(el)
    });
  });
  const storageObjectTypesToReturn = await Promise.all(
    storageObjects.map(async (so: any) => ({
      ...so,
      file: (await getBase64FilesInStorageForEntity('storageObject', so.id)) || [],
    }))
  )  
  const dt = categorizeByTypes(storageObjectTypesToReturn);
  const dt2 =  await Promise.all(
    dt.map(async (so, ind) => ({
      ...so,
      file: (await getBase64FilesInStorageForEntity('storageObjectType', so.id)) || [],
    }))
  )  
  const totalCount = await prismaClient.storageObjectType.count({ where: whereFilter })
  const totalPages = Math.ceil(totalCount / pagination.pageSize)
  return { totalPages, currentPage: pagination.page, data: dt2 }
}
