import { StorageObject, StorageObjectType } from '@prisma/client'

export function categoriseByTypes(storageObjects: (StorageObject & { storageObjectType: StorageObjectType })[]) {
  const typesWithObjects: (StorageObjectType & { storageObject: StorageObject[] })[] = []
  storageObjects.forEach((storageObject) => {
    if (!typesWithObjects.find((t) => t.id === storageObject.storageObjectType.id)) {
      typesWithObjects.push({ ...storageObject.storageObjectType, storageObject: [] })
    }
    const index = typesWithObjects.findIndex((t) => t.id === storageObject.storageObjectType.id)
    const { storageObjectType, ...rest } = storageObject
    if (index !== null) {
      typesWithObjects[index].storageObject.push(rest)
    }
  })
  return typesWithObjects
}
