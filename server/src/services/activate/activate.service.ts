export const isActivationTokenExpired = (expiryDate: Date | undefined) => {
  if (!expiryDate) {
    return true
  }
  const expiry = new Date(expiryDate)
  return expiry < new Date()
}

export const compareTokens = (token1: string, token2: string) => {
  return token1 === token2
}
