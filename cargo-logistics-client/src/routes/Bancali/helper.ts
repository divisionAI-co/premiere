export const checkIfPositionHasEnoughSpace = (
  pallets: any[],
  location: any,
  mqEffective: string
) => {
  // pallets in the location
  const locationPallets = pallets.filter((x) => {
    if (`${x.aisle}-${x.position}-${x.post}` === location.coordinates) {
      return x;
    }
  });
  const totalMq = locationPallets.reduce(
    (acc, val) => acc + Number(val.mqEffective),
    0
  );
  if (Number(location.mqEffective) < Number(totalMq) + Number(mqEffective)) {
    return false;
  }
  return true;
};
