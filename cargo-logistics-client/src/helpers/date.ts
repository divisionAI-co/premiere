export const getPreviousMonth = () => {
    var newDate = new Date();
    newDate.setMonth(newDate.getMonth() - 1)
    return newDate.toISOString().split('T')[0]
}
