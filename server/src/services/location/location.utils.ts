import prismaClient from '../../../prisma/client'
import { SPECIAL_LOCATION_COORDINATES } from '@/utils'

export const SOMEWHERE_SPECIAL_SYMBOL = '0'

function isValidCoordinate(coordinate: string) {
  if (coordinate === SPECIAL_LOCATION_COORDINATES || !coordinate) {
    return false
  }
  const pattern = /^[A-Za-z0-9]{2}-[A-Za-z0-9]{3}-[A-Za-z0-9]{3}$/
  if (!pattern.test(coordinate)) {
    return false
  }
  const alphanumericNonZeroRegex = /[a-zA-Z1-9]/
  for (const part of coordinate.split('-')) {
    if (alphanumericNonZeroRegex.test(part) && part.includes(SOMEWHERE_SPECIAL_SYMBOL)) {
      return false
    }
  }
  const [first, second, third] = coordinate.split('-')
  if (first.includes(SOMEWHERE_SPECIAL_SYMBOL) && !second.includes(SOMEWHERE_SPECIAL_SYMBOL)) {
    return false
  }
  return !(second.includes(SOMEWHERE_SPECIAL_SYMBOL) && !third.includes(SOMEWHERE_SPECIAL_SYMBOL))
}

export async function validateLocationDetails(locationDetails: {
  existingLocationId?: string
  coordinates: string
  warehouseId: string
}) {
  if (!isValidCoordinate(locationDetails.coordinates)) {
    throw { statusCode: 400, message: 'Invalid coordinates!' }
  }
  const warehouse = await prismaClient.warehouse.findUnique({ where: { id: locationDetails.warehouseId } })
  if (!warehouse) {
    throw { statusCode: 404, message: 'Warehouse not found.' }
  }
  let skipExistingLocation = {}
  if (locationDetails.existingLocationId) {
    skipExistingLocation = { id: { not: locationDetails.existingLocationId } }
  }
  const numberOfLocations = await prismaClient.location.count({
    where: {
      coordinates: locationDetails.coordinates,
      warehouseId: locationDetails.warehouseId,
      ...skipExistingLocation
    }
  })
  if (numberOfLocations) {
    throw { statusCode: 400, message: 'Location coordinates are already used in this warehouse' }
  }
}

export async function getSpecialValueCoordinates(coordinate: string, warehouseId: string) {
  const [first, second, third] = coordinate.split('-')
  const specialCoordinates = []
  if (!third.includes(SOMEWHERE_SPECIAL_SYMBOL)) {
    const newCoordinate = `${first}-${second}-${SOMEWHERE_SPECIAL_SYMBOL.repeat(3)}`
    if (!(await prismaClient.location.findFirst({ where: { warehouseId, coordinates: newCoordinate } }))) {
      specialCoordinates.push(newCoordinate)
    }
  }
  if (!second.includes(SOMEWHERE_SPECIAL_SYMBOL)) {
    const newCoordinate = `${first}-${SOMEWHERE_SPECIAL_SYMBOL.repeat(3)}-${SOMEWHERE_SPECIAL_SYMBOL.repeat(3)}`
    if (!(await prismaClient.location.findFirst({ where: { warehouseId, coordinates: newCoordinate } }))) {
      specialCoordinates.push(newCoordinate)
    }
  }
  return specialCoordinates
}
