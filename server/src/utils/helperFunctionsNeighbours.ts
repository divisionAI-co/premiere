
export const generateName = (positions: string[]): string => {
  const extractPart = (position: string) => {
    const [xx, yyyy, aa] = position.split('-')
    return { xx, yyyy, aa }
  }

  const [first, second, third] = positions.map((pos) => extractPart(pos))

  if (second && !third) {
    return `${first.xx}-${first.yyyy}-${first.aa}/${second.aa}`
  } else if (!second && third) {
    return `${first.xx}-${first.yyyy}-${first.aa}/${third.aa}`
  } else if (second && third) {
    return `${first.xx}-${first.yyyy}-${first.aa}/${second.aa}/${third.aa}`
  }
  return `${first.xx}-${first.yyyy}-${first.aa}`
}

export const sortPositions = (positions: (string | null)[]): string[] => {
  return positions.filter((pos: string | null): pos is string => pos !== null).sort()
}

export const generateKey = (positions: any, warehouseId: string) => {
  const sortedPositions = sortPositions(positions)
  return `${sortedPositions.join('-')}-${warehouseId}`
}
