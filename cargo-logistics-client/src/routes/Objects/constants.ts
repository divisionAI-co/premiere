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
      key: "eanCode",
    },
    {
      label: "Dipartimento",
      key: "department",
      key2: "name"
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
  ]
  const columns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Im",
      key: "image",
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
      key: "eanCode",
    },
    {
      label: "Data",
      key: "entryDate",
    },
    {
      label: "Cliente",
      key: "department",
      key2: "clientCompany",
      key3: "name"
    },
    {
      label: "Dipartimento",
      key: "department",
      key2: "name"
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

const bancaliColumns = [
  {
    label: "F",
    key: "isFlagged",
  },
  {
    label: "Im",
    key: "image",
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
]

export {
  columns as objectTypeColumns,
  objectColumns,
  bancaliColumns
}
