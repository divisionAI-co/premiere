
// export const generateName = (positions: string[]): string => {
//   const extractPart = (position: string) => {
//     const [xx, yyyy, aa] = position.split('-');
//     return { xx, yyyy, aa };
//   };

//   const [first, second, third] = positions.map((pos) => extractPart(pos));

//   const formatPart = (part1: string, part2?: string, part3?: string) => {
//     // If part2 or part3 are provided, check if they are equal to part1 and conditionally concatenate
//     if (part2 && part3) {
//       return part1 === part2 && part2 === part3
//         ? `${part1}`
//         : `${part1}${part1 !== part2 ? `/${part2}` : ""}${part1 !== part3 ? `/${part3}` : ""}`;
//     } else if (part2 && !part3) {
//       return part1 === part2 ? `${part1}` : `${part1}/${part2}`;
//     } else if (!part2 && part3) {
//       return part1 === part3 ? `${part1}` : `${part1}/${part3}`;
//     }
//     return part1;
//   };

//   if (second && !third) {
//     return `${formatPart(first.xx, second.xx)}-${formatPart(first.yyyy, second.yyyy)}-${formatPart(first.aa, second.aa)}`;
//   } else if (!second && third) {
//     return `${formatPart(first.xx, third.xx)}-${formatPart(first.yyyy, third.yyyy)}-${formatPart(first.aa, third.aa)}`;
//   } else if (second && third) {
//     return `${formatPart(first.xx, second.xx, third.xx)}-${formatPart(first.yyyy, second.yyyy, third.yyyy)}-${formatPart(first.aa, second.aa, third.aa)}`;
//   }
//   return `${first.xx}-${first.yyyy}-${first.aa}`;
// };

export const generateName = (positions: string[]): string => {
  const extractPart = (position: string) => {
    const [xx, yyyy, aa] = position.split('-');
    return { xx, yyyy, aa };
  };

  const [first, second, third] = positions.map((pos) => extractPart(pos));

  const formatPart = (part1: string, part2?: string, part3?: string) => {
    // If part2 and part3 are provided
    if (part2 && part3) {
      // If part1 and part3 are the same but part2 is different, return all three parts
      if (part1 === part3 && part2 !== part1) {
        return `${part1}/${part2}/${part3}`;
      }
      // Otherwise, return the concatenated string based on differences
      return part1 === part2 && part2 === part3
        ? `${part1}`
        : `${part1}${part1 !== part2 ? `/${part2}` : ""}${part1 !== part3 ? `/${part3}` : ""}`;
    }
    // If part2 exists but part3 doesn't
    else if (part2 && !part3) {
      return part1 === part2 ? `${part1}` : `${part1}/${part2}`;
    }
    // If part3 exists but part2 doesn't
    else if (!part2 && part3) {
      return part1 === part3 ? `${part1}` : `${part1}/${part3}`;
    }
    return part1;
  };

  // Check how to format the parts depending on how many positions are available
  if (second && !third) {
    return `${formatPart(first.xx, second.xx)}-${formatPart(first.yyyy, second.yyyy)}-${formatPart(first.aa, second.aa)}`;
  } else if (!second && third) {
    return `${formatPart(first.xx, third.xx)}-${formatPart(first.yyyy, third.yyyy)}-${formatPart(first.aa, third.aa)}`;
  } else if (second && third) {
    return `${formatPart(first.xx, second.xx, third.xx)}-${formatPart(first.yyyy, second.yyyy, third.yyyy)}-${formatPart(first.aa, second.aa, third.aa)}`;
  }
  return `${first.xx}-${first.yyyy}-${first.aa}`;
};

export const sortPositions = (positions: (string | null)[]): string[] => {
  return positions.filter((pos: string | null): pos is string => pos !== null).sort()
}

export const generateKey = (positions: any, warehouseId: string) => {
  const sortedPositions = sortPositions(positions)
  return `${sortedPositions.join('-')}-${warehouseId}`
}
