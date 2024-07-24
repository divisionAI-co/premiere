import prismaClient from '../../../prisma/client'
import { SPECIAL_LOCATION_COORDINATES } from '@/utils'

export const DOUBLE_SPECIAL_SYMBOL = '00'
export const TRIPLE_SPECIAL_SYMBOL = '000'
export const QUADRUPLE_SPECIAL_SYMBOL = '0000'

function isValidCoordinate(coordinate: string) {
  if (coordinate === SPECIAL_LOCATION_COORDINATES || !coordinate) {
    return false
  }
  const pattern = /^[A-Za-z0-9]{2}-[A-Za-z0-9]{4}-[A-Za-z0-9]{3}$/
  if (!pattern.test(coordinate)) {
    return false
  }

  const [first, second, third] = coordinate.split('-')

  if (
    first.includes(DOUBLE_SPECIAL_SYMBOL) ||
    second.includes(QUADRUPLE_SPECIAL_SYMBOL) ||
    third.includes(TRIPLE_SPECIAL_SYMBOL)
  ) {
    return false
  }

  if (first.includes(DOUBLE_SPECIAL_SYMBOL) && !second.includes(QUADRUPLE_SPECIAL_SYMBOL)) {
    return false
  }
  return !(second.includes(QUADRUPLE_SPECIAL_SYMBOL) && !third.includes(TRIPLE_SPECIAL_SYMBOL))
}

export async function validateLocationDetails(locationDetails: {
  existingLocationId?: string
  coordinates: string
  warehouseId: string
}) {
  if (!isValidCoordinate(locationDetails.coordinates)) {
    console.log('Invalid coordinates!9999')
    console.log(locationDetails.coordinates, '===<')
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
    throw { statusCode: 400, message: `Posizione ${locationDetails.coordinates} già definita.` }
  }
}

export async function getSpecialValueCoordinates(coordinate: string, warehouseId: string) {
  const [first, second, third] = coordinate.split('-')
  const specialCoordinates = []
  if (!third.includes(TRIPLE_SPECIAL_SYMBOL)) {
    const newCoordinate = `${first}-${second}-${TRIPLE_SPECIAL_SYMBOL}`
    if (!(await prismaClient.location.findFirst({ where: { warehouseId, coordinates: newCoordinate } }))) {
      specialCoordinates.push(newCoordinate)
    }
  }
  if (!second.includes(QUADRUPLE_SPECIAL_SYMBOL)) {
    const newCoordinate = `${first}-${QUADRUPLE_SPECIAL_SYMBOL}-${TRIPLE_SPECIAL_SYMBOL}`
    if (!(await prismaClient.location.findFirst({ where: { warehouseId, coordinates: newCoordinate } }))) {
      specialCoordinates.push(newCoordinate)
    }
  }
  return specialCoordinates
}
