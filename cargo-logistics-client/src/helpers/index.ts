import { jwtDecode } from "jwt-decode";

export const getIsAuthenticatedUser = () => {
  try {
    const token = localStorage.getItem("access_token");
    if (!token) {
      return undefined;
    }

    const { userName, userRole, userId } = jwtDecode<{
      userName: string;
      userRole: string;
      userId: string;
      exp: number;
    }>(token as string);

    if (userName) {
      return {
        name: userName,
        role: userRole,
        id: userId,
        token: token,
      };
    } else {
      return undefined;
    }
  } catch (error) {
    console.log(error);
    return undefined;
  }
};

export const formatDate = (inputDate: Date | string) => {
  const date = new Date(inputDate);

  const day = date.getUTCDate().toString().padStart(2, "0");
  const month = (date.getUTCMonth() + 1).toString().padStart(2, "0");
  const year = date.getUTCFullYear();

  // Format the date string as DD/MM/YYYY
  return `${day}/${month}/${year}`;
};

export const removeTuttiOption = (
  optionsArray: { label: string; value: string; id?: string }[]
) => {
  return optionsArray.filter((item) => item.value !== "all");
};

export const checkTuttiOption = (
  optionsArray: { label: string; value: string; id?: string }[]
) => {
  return optionsArray.some((item) => item.value === "all");
};

export const addTuttiOption = (
  optionsArray: {
    label: string;
    value: string;
    id?: string;
    shouldSelectAll?: boolean;
  }[]
) => {
  if (!Array.isArray(optionsArray)) {
    return;
  }
  const a = [...optionsArray];

  if (!Array.isArray(a) || a.findIndex((it) => it?.value == "all") != -1) {
    return;
  }
  a.unshift({
    label: "Tutti",
    value: "all",
    shouldSelectAll: true,
  });

  return a;
};

export const addExternalSupplier = (
  array1: { label: string; value: string }[],
  array2: { label: string; value: string }[]
) => {
  if (!Array.isArray(array1) || !Array.isArray(array2)) {
    return [];
  }

  const resultArray1 = [...array1];
  const resultArray2 = [...array2];

  if (resultArray2.length > 0) {
    resultArray2.unshift({
      label: "Fornitore Esterno",
      value: "Fornitore Esterno",
    });
  } else {
    resultArray2.push({
      label: "Fornitore Esterno",
      value: "Fornitore Esterno",
    });
  }

  if (resultArray1.length > 0) {
    resultArray1.unshift({
      label: "----------------",
      value: "----------------",
    });
  } else {
    resultArray1.push({
      label: "----------------",
      value: "----------------",
    });
  }

  const combinedArray = [...resultArray2, ...resultArray1];

  return combinedArray;
};


export const addAllOptions = (
  array1: { label: string; value: string }[],
  array2: { label: string; value: string }[]
) => {
  if (!Array.isArray(array1) || !Array.isArray(array2)) {
    return [];
  }

  const combinedArray = [...array1, ...array2];

  return combinedArray;
};

export const createPallet = (pallet: any | null) => {
  if(pallet !== null) return pallet

  return {
    "location": {
        "coordinates": "",
        "warehouse": {
            "id": "",
            "name": "",
            "streetName": "",
            "postCode": null,
            "locality": null,
            "province": null,
            "country": "",
            "clientCompanyId": "",
            "order": null
        }
    },
    "code": "-",
    "id": ""
}
}

export const createWarehouse = (warehouse: any) => {
  return warehouse;
}