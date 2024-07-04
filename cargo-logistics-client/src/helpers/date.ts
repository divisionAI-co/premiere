export const getMonth = (previousNumber: number = 0) => {
    var newDate = new Date();
    newDate.setMonth(newDate.getMonth() - previousNumber)
    return newDate.toISOString().split('T')[0]
}