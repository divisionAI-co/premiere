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
  optionsArray: { label: string; value: string; id?: string }[]
) => {
  if (!Array.isArray(optionsArray)) {
    return;
  }
  const a = [...optionsArray];

  if (!Array.isArray(a) || a.findIndex((it) => it?.value == "all") != -1) {
    return;
  }
  a.unshift({
    label: "Fornitore Esterno",
    value: "Fornitore Esterno",
  });

  return a;
};
