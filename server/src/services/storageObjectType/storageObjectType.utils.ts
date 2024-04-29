import EanGenerator from 'ean-generator'

const eanGenerator = new EanGenerator(['030', '031', '039'])

export function generateEanCode() {
  return eanGenerator.create({ countryCode: '123', vendorEan: '456789' })
}
