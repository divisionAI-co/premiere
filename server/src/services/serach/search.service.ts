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

  let warehouseQuery = {};
  if (searchDetails.warehouseId) {
    const warehouseEquality = Array.isArray(searchDetails.warehouseId)
      ? { warehouseId: { in: searchDetails.warehouseId } }
      : { warehouseId: searchDetails.warehouseId };
    warehouseQuery = { pallet: { location: { ...warehouseEquality } } };
  }

  let clientWarehouseQuery = {};
  if (searchDetails.warehouseId) {
    const warehouseEquality = Array.isArray(searchDetails.warehouseId)
      ? { warehouseId: { in: searchDetails.warehouseId } }
      : { warehouseId: searchDetails.warehouseId };
    clientWarehouseQuery = { warehouse: {...warehouseEquality} };
  }
  let nameQuery = {}
  if (searchDetails.name) {
    nameQuery = {
      OR: [
        { storageObjectType: {name: { contains: searchDetails.name, mode: 'insensitive' }}},
        { storageObjectType: {description: { contains: searchDetails.name, mode: 'insensitive' }}},
        { storageObjectType: {eanCode: { contains: searchDetails.name, mode: 'insensitive' }}},
        { name: { contains: searchDetails.name, mode: 'insensitive' } },
        { pallet: {
            OR: [
              { location: { coordinates: { contains: searchDetails.name, mode: 'insensitive' } } },
              { code: { contains: searchDetails.name, mode: 'insensitive' } }
            ]
          }
        },
      ]
    };
  }

  let clientNameQuery = {};
  if (searchDetails.name) {
    clientNameQuery = {
      OR: [
        { storageObjectType: { name: { contains: searchDetails.name, mode: 'insensitive' } } },
        { storageObjectType: { description: { contains: searchDetails.name, mode: 'insensitive' } } },
        { storageObjectType: { eanCode: { contains: searchDetails.name, mode: 'insensitive' } } },
        { name: { contains: searchDetails.name, mode: 'insensitive' } },
      ]
    };
  }

  let flagQuery = {};
  if (searchDetails.flag !== undefined) {
    flagQuery = Array.isArray(searchDetails.flag)
      ? {
          OR: searchDetails.flag.map((value) => ({
            flag: value === 'true' 
          }))
        }
      : {
          flag: searchDetails.flag === 'true'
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

  // Search for StorageObjects
  const storageObjectWhereFilter = {
    AND: [
      { ...clientCompanyQuery },
      { ...departmentQuery },
      { ...clientWarehouseQuery },
      { ...nameQuery },
      { ...permissionConstraint },
      { ...flagQuery }
    ]
  };

  const storageObjects = await prismaClient.storageObject.findMany({
    where: storageObjectWhereFilter,
    include: {
      storageObjectType: {
        include: {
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
          id: true,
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
      },
    }
  });

  // Search for ClientStorageObjects
  const clientStorageObjectWhereFilter = {
    AND: [
      { ...clientCompanyQuery },
      { ...departmentQuery },
      { ...warehouseQuery },
      { ...clientNameQuery },
      { ...permissionConstraint },
      { ...flagQuery }
    ]
  };

  const clientStorageObjects = await prismaClient.clientStorageObject.findMany({
    where: clientStorageObjectWhereFilter,
    include: {
      storageObjectType: {
        include: {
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
      warehouse: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  // Combine both results
  const combinedObjects = [
    ...storageObjects.map(so => ({
      ...so,
      pallet: so.pallet ? { code: so.pallet.code, location: so.pallet.location } : null, // Handle pallet if it exists
      warehouse: so.pallet?.location?.warehouse || null, // Get warehouse from pallet if it exists
      palletId: so.pallet?.id || null, // Ensure palletId exists
      type: 'storageObject', // To differentiate the types
    })),
    ...clientStorageObjects.map(cso => ({
      ...cso,
      pallet: null, // clientStorageObject doesn't have a pallet
      warehouse: cso.warehouse, // clientStorageObject has a warehouse directly
      palletId: null, // Explicitly set palletId to null for clientStorageObject
      type: 'clientStorageObject', // To differentiate the types
    })),
  ];

  const objectsWithFiles = await Promise.all(
    combinedObjects.map(async (obj) => ({
      ...obj,
      file: (await getBase64FilesInStorageForEntity('storageObject', obj.id)) || [],
    }))
  );

  const categorizedObjects = categorizeByTypes(objectsWithFiles);

  const categorizedObjectsWithImages =  await Promise.all(
    categorizedObjects.map(async (current, ind) => ({
      ...current,
      file: (await getBase64FilesInStorageForEntity('storageObjectType', current.id)) || [],
    }))
  )

  const totalCount = categorizedObjectsWithImages.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const paginatedData = categorizedObjectsWithImages.slice(skip, skip + take);
  
  return { totalPages, currentPage: pagination.page, data: paginatedData };
}
