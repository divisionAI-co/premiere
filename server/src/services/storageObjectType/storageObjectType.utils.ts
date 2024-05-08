import EanGenerator from 'ean-generator'

const eanGenerator = new EanGenerator(['030', '031', '039'])

export function generateEanCode() {
  return eanGenerator.create({ countryCode: '123', vendorEan: '456789' })
}

// @ts-expect-error-err
export function generateEanCodeAndSave(length, data, key, cb) {
  try {
    const eanCode = generateRandomCode(length)
    data[key] = eanCode
    return cb(data)
  } catch (error) {
    generateEanCodeAndSave(length, data, key, cb)
  }
}

function generateRandomCode(length: number) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length)
    result += characters.charAt(randomIndex)
  }

  return result
}
