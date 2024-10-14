export const calculateMqEffective = (formValues: any) => {
  if(Number(formValues.mqEffective) > 0 && Number(formValues.mqEffective) <= 1) {
    return 1;
  } else if(Number(formValues.mqEffective) > 1 && Number(formValues.mqEffective) <= 2) {
    return 2;
  } else if(Number(formValues.mqEffective) > 2 && Number(formValues.mqEffective) <= 3) {
    return 3;
  } else 
    return Number(formValues.mqEffective);
}
