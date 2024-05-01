import prismaClient from '../../../prisma/client'
import { SPECIAL_LOCATION_COORDINATES } from '../../utils'

function isValidCoordinate(coordinate: string) {
  if (coordinate === SPECIAL_LOCATION_COORDINATES || !coordinate) {
    return false
  }
  const pattern = /^[A-Za-z0-9*]{2}-[A-Za-z0-9*]{3}-[A-Za-z0-9*]{3}$/
  if (!pattern.test(coordinate)) {
    return false
  }
  const alphanumericRegex = /[a-zA-Z0-9]/
  for (const part of coordinate.split('-')) {
    if (alphanumericRegex.test(part) && part.includes('*')) {
      return false
    }
  }
  const [first, second, third] = coordinate.split('-')
  if (first.includes('*') && !second.includes('*')) {
    return false
  }
  return !(second.includes('*') && !third.includes('*'))
}

export async function validateLocationDetails(locationDetails: {
  existingLocationId?: string
  coordinates: string
  warehouseId: string
}) {
  if (!isValidCoordinate(locationDetails.coordinates)) {
    throw new Error('Invalid coordinates!')
  }
  const warehouse = await prismaClient.warehouse.findUnique({ where: { id: locationDetails.warehouseId } })
  if (!warehouse) {
    throw new Error('Warehouse not found.')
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
    throw new Error('Location coordinates are already used in this warehouse')
  }
}
