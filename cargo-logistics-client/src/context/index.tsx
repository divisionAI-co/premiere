import React, { Dispatch, SetStateAction, useState } from "react";
import { Tabs } from "../enum";

export interface User {
  name: string;
  id: string;
  role: string;
  // role: "ADMIN" | "CLIENT" | "COWORKER" | "";
  token: string;
  tabs?: { [val in Tabs]: { canEdit: boolean } }[];
}

type ModalType = {
  status: boolean;
  type: "warning" | "error" | "";
  text?: string;
  onContinue: () => void;
  onCancel?: () => void;
};

type SearchCriteriaType = {
  input: string;
  flag: string[];
  clients: string[];
  departments: string[];
  premiere_magazines: string[];
  clients_magazines: string[];
  reset: boolean;
};

interface ContextData {
  user: User;
  changeUserData: (payload: User) => void;
  showConfirmationModal?: ModalType;
  setShowConfirmationModal?: (val: ModalType) => void;
  tabs?: { [val in Tabs]: { canEdit: boolean } }[];
  setTabs: (val: never) => void;
  searchCriteria: SearchCriteriaType;
  setSearchCriteria: Dispatch<SetStateAction<SearchCriteriaType>>;
}

export const Context = React.createContext<ContextData>({
  user: {
    name: "",
    id: "",
    role: "",
    token: "",
    tabs: undefined,
  },
  showConfirmationModal: {
    status: false,
    type: "warning",
    onContinue: () => {},
    onCancel: () => {},
  },
  changeUserData: () => {},
  setShowConfirmationModal: () => {},
  tabs: [],
  setTabs: () => {},
  searchCriteria: {
    input: "",
    flag: [],
    clients: [],
    departments: [],
    premiere_magazines: [],
    clients_magazines: [],
    reset: true,
  },
  setSearchCriteria: () => {},
});

export interface IProviderProps {
  preFilledUser?: User;
  children: React.ReactNode;
}

export const ContextProvider: React.FC<IProviderProps> = ({
  preFilledUser,
  children,
}) => {
  const [user, setUser] = useState(preFilledUser as User);

  const [showConfirmationModal, setShowConfirmationModal] = useState<ModalType>(
    {
      status: false,
      type: "warning",
      onContinue: () => {},
      onCancel: () => {},
    }
  );

  const [tabs, stateSetter] = useState([]);

  const [searchCriteria, setSearchCriteria] = useState<SearchCriteriaType>({
    input: "",
    flag: [],
    clients: [],
    departments: [],
    premiere_magazines: [],
    clients_magazines: [],
    reset: true,
  });

  // Function to toggle the theme between light and dark
  const changeUserData = (payload: User) => {
    setUser(payload);
  };

  const setTabs = (payload: never) => {
    stateSetter(payload);
  };

  return (
    <Context.Provider
      value={{
        user,
        changeUserData,
        showConfirmationModal,
        setShowConfirmationModal,
        tabs,
        setTabs,
        searchCriteria,
        setSearchCriteria,
      }}
    >
      {children}
    </Context.Provider>
  );
};
