const objectColumns = [
  {
    label: "F",
    key: "isFlagged",
  },
  {
    label: "Pz.",
    key: "quantity",
  },
  {
    label: "Codice",
    key: "name",
  },
  {
    label: "Dipartimento",
    key: "department",
    key2: "name",
  },
  {
    label: "Ricevuto Da",
    key: "position",
  },
  {
    label: "Posizione",
    key: "position",
  },
  {
    label: "Bancale",
    key: "position",
  },
  {
    label: "Stato",
    key: "state",
  },
];
const columns = [
  {
    label: "F",
    key: "isFlagged",
  },
  {
    label: "Im",
    key: "images",
  },
  {
    label: "N",
    key: "note",
  },
  {
    label: "Pz.",
    key: "quantity",
  },
  {
    label: "Codice",
    key: "name",
  },
  {
    label: "Data",
    key: "entryDate",
  },
  {
    label: "Cliente",
    key: "department",
    key2: "clientCompany",
    key3: "name",
  },
  {
    label: "Dipartimento",
    key: "department",
    key2: "name",
  },
  {
    label: "Ricevuto Da",
    key: "position",
  },
  {
    label: "Posizione",
    key: "pallet",
    key2: "location",
    key3: "coordinates",
  },
  {
    label: "Bancale",
    key: "pallet",
    key2: "code",
  },
  {
    label: "Stato",
    key: "state",
  },
];

const bancaliColumns = [
  {
    label: "F",
    key: "isFlagged",
  },
  {
    label: "Im",
    key: "images",
  },
  {
    label: "N",
    key: "note",
  },
  {
    label: "Codice",
    key: "code",
  },
  {
    label: "Data",
    key: "date",
  },
  {
    label: "Magazzino",
    key: "warehouseName",
  },
  {
    label: "Campata",
    key: "position",
  },
];

export { columns as objectTypeColumns, objectColumns, bancaliColumns };
