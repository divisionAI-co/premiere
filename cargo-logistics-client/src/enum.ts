export interface ClientType {
  code: string;
  id: string;
  label: string;
  gucciShowroom: number;
}

export enum INPUT_TYPES {
  INPUT = "INPUT",
  CHECK_BOX = "CHECKBOX",
}

export enum ACTION_TYPES {
  ADD = "ADD",
  DELETE = "DELETE",
  EDIT = "EDIT",
  SEPARA = "SEPARA",
}

export enum UserTypes {
  ADMINISTRATOR = "ADMIN",
  COWORKER = "COWORKER",
  CLIENT = "CLIENT",
}

export const userTypeOptions = [
  { label: "Amministratore", value: UserTypes.ADMINISTRATOR },
  { label: "Coworker", value: UserTypes.COWORKER },
];

export interface OptionType {
  label: string;
  value: string;
  shouldSelectAll?: boolean;
  optionalLabel?: string;
}

export enum Tabs {
  CLIENTS = "CLIENTS",
  OBJECTS = "OBJECTS",
  MAGAZINES = "MAGAZINES",
  PALLETS = "PALLETS",
  FIRSTREPORT = "REPORT 1",
  SECONDREPORT = "REPORT 2",
  USERS = "USERS",
}

export const CAN_EDIT = "CAN_EDIT";

export const rolePermissionsMap = {
  [UserTypes.ADMINISTRATOR]: {
    [Tabs.CLIENTS]: {
      show: true,
      canEdit: true,
      label: "Clienti",
      to: "clients",
    },
    [Tabs.OBJECTS]: {
      show: true,
      canEdit: true,
      label: "Oggetti",
      to: "objects",
    },
    [Tabs.MAGAZINES]: {
      show: true,
      canEdit: true,
      label: "Magazzini",
      to: "magazzini",
    },
    [Tabs.PALLETS]: {
      show: true,
      canEdit: true,
      label: "Bancali",
      to: "bancali",
    },
    [Tabs.FIRSTREPORT]: {
      show: true,
      canEdit: true,
      label: "Report1",
      to: "first/report",
    },
    [Tabs.SECONDREPORT]: {
      show: true,
      canEdit: true,
      label: "Report2",
      to: "second/report",
    },
    [Tabs.USERS]: {
      show: true,
      canEdit: true,
      label: "Utenti",
      to: "users",
    },
  },
  [UserTypes.COWORKER]: {
    [Tabs.CLIENTS]: {
      show: true,
      canEdit: false,
      label: "Clienti",
      to: "clients",
    },
    [Tabs.OBJECTS]: {
      show: true,
      canEdit: true,
      label: "Oggetti",
      to: "objects",
    },
    [Tabs.MAGAZINES]: {
      show: false,
      canEdit: false,
      label: "Magazzini",
      to: "magazzini",
    },
    [Tabs.PALLETS]: {
      show: true,
      canEdit: true,
      label: "Bancali",
      to: "bancali",
    },
    [Tabs.FIRSTREPORT]: {
      show: true,
      canEdit: true,
      label: "Report 1",
      to: "first/report",
    },
    [Tabs.SECONDREPORT]: {
      show: true,
      canEdit: true,
      label: "Report 2",
      to: "second/report",
    },
    // [Tabs.USERS]: {
    //   show: false,
    //   canEdit: false,
    //   label: "Utenti",
    //   to: "users",
    // },
  },
  [UserTypes.CLIENT]: {
    [Tabs.CLIENTS]: {
      show: false,
      canEdit: false,
      label: "Clienti",
      to: "clients",
    },
    [Tabs.OBJECTS]: {
      show: true,
      canEdit: false,
      label: "Oggetti",
      to: "objects",
    },
    // [Tabs.MAGAZINES]: {
    //   show: false,
    //   canEdit: false,
    //   label: "Magazzini",
    //   to: "magazzini",
    // },
    [Tabs.PALLETS]: {
      show: false,
      canEdit: false,
      label: "Bancali",
      to: "bancali",
    },
    // [Tabs.USERS]: {
    //   show: false,
    //   canEdit: false,
    //   label: "Utenti",
    //   to: "users",
    // },
  },
};

export enum QuantityType {
  SINGLE = "SINGLE",
  MULTIPLE = "MULTIPLE",
}

export enum ObjectStates {
  NUOVO = "NUOVO",
  BUONO = "BUONO",
  PESSIMO = "PESSIMO",
}

export type StorageObject = {
  id: string;
  name: string;
  note: string;
  description: string;
  company: string;
  quantity: number;
  state: ObjectStates;
  entryDate: string;
  origin: string;
  updatedAt: string;
  storageObjectTypeId: string;
  palletId: string;
  departmentId: string;
  cdc: string;
};

export type SearchResults = {
  id: string;
  name: string;
  eanCode: string;
  dimensions: string;
  description: string;
  quantityType: QuantityType;
  storageObject: StorageObject[];
};
