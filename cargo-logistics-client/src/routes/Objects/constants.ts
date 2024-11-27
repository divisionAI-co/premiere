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
    label: "Provenienza",
    key: "origin",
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
    label: "Data Ultimo Movimento",
    key: "lastMovementDate",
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
    label: "Provenienza",
    key: "origin",
  },
  {
    label: "Posizione",
    key: "position",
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
    direction: "center",
  },
  {
    label: "Im",
    key: "images",
    direction: "center",
  },
  {
    label: "N",
    key: "note",
    direction: "center",
  },
  {
    label: "Codice",
    key: "code",
  },
  {
    label: "Data Primo Ingresso",
    key: "date",
  },
  {
    label: "Magazzino",
    key: "warehouseName",
  },
  {
    label: "Posizione",
    key: "position",
  },
];

export { columns as objectTypeColumns, objectColumns, bancaliColumns };
