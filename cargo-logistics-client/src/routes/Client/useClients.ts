import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useState, useContext } from "react";
import { ACTION_TYPES } from "../Magazines/useMagazines";
import { EnqueueSnackbar } from "notistack";
import { Context } from "../../context";

const useClients = (enqueueSnackbar: EnqueueSnackbar) => {
  const actions = [
    {
      label: "Nuovo Cliente",
      onClick: () => {
        setShowNewClientInputs(true);
      },
    },
    {
      label: "Modifica lista",
      onClick: () => {
        setShowEditingTools(!showEditingTools);
      },
    },
  ];

  const { setShowConfirmationModal } = useContext(Context);
  const [showNewClientInputs, setShowNewClientInputs] = useState(false);
  const [newClientInfo, setNewClientInfo] = useState({
    label: "",
    code: "",
    gucciShowroom: 0,
  });

  const [showEditingTools, setShowEditingTools] = useState(false);
  const [showEditClient, setShowEditClient] = useState({
    status: false,
    row: 0,
  });
  const [editClientInfo, setEditClientInfo] = useState({
    label: "",
    code: "",
    gucciShowroom: 0,
  });

  const {
    data: clients,
    isLoading,
    isFetching,
    error: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const res = await axios.get(
        `${process.env.REACT_URI}/api/clientCompanies`
      );

      const mappedResponse =
        Array.isArray(res?.data?.data) &&
        res?.data?.data?.map(
          (item: {
            id: string;
            code: string;
            name: string;
            gucciShowroom: number;
          }) => {
            return {
              id: item.id,
              code: item.code,
              label: item.name,
              gucciShowroom: item.gucciShowroom,
            };
          }
        );

      return mappedResponse;
    },
  });

  const { mutate: mutateAsync, isPending } = useMutation({
    mutationKey: ["clients"],
    mutationFn: async ({
      type,
      id,
      body,
    }: {
      type: ACTION_TYPES;
      id?: string;
      body?: object;
    }) => {
      try {
        switch (type) {
          case ACTION_TYPES.ADD: {
            const res = await axios.post(
              `${process.env.REACT_URI}/api/clientCompanies/add`,
              {
                ...body,
              }
            );

            await refetchClients();
            setShowNewClientInputs(false);
            setNewClientInfo({ label: "", code: "", gucciShowroom: 0 });
            setShowEditingTools(false);
            return res.data;
          }
          case ACTION_TYPES.EDIT: {
            const res = await axios.patch(
              `${process.env.REACT_URI}/api/clientCompanies/${id}`,
              {
                ...body,
              }
            );

            await refetchClients();
            setShowEditClient({ status: false, row: 0 });
            setEditClientInfo({ label: "", code: "", gucciShowroom: 0 });
            setShowEditingTools(false);
            return res;
          }
          case ACTION_TYPES.DELETE: {
            // try {
            const res = await axios.delete(
              `${process.env.REACT_URI}/api/clientCompanies/${id}`
            );

            await refetchClients();
            setShowEditingTools(false);
            return res;
          }
        }
      } catch (error: unknown) {
        if (type === ACTION_TYPES.DELETE) {
          setShowConfirmationModal?.({
            status: true,
            type: "error",
            text: `Non è possibile eliminare il cliente`,
            onContinue: () => {
              setShowEditClient((prev) => ({
                ...prev,
                status: false,
              }));
            },
          });
        } else {
          enqueueSnackbar(
            // @ts-expect-error-error
            error?.response?.data ||
              error?.message ||
              "Qualcosa è andato storto",
            {
              variant: "error",
            }
          );
        }
      }
    },
  });

  const saveClient = () => {
    // ToDo: Validate Inputs
    if (!newClientInfo.label || !newClientInfo.code) {
      return;
    }

    mutateAsync({
      type: ACTION_TYPES.ADD,
      body: {
        name: newClientInfo.label,
        code: newClientInfo.code,
        gucciShowroom: newClientInfo.gucciShowroom || 0,
      },
    });
  };

  const editClient = async (id: string) => {
    mutateAsync({
      type: ACTION_TYPES.EDIT,
      id,
      body: {
        name: editClientInfo.label,
        code: editClientInfo.code,
        gucciShowroom: editClientInfo.gucciShowroom,
      },
    });
  };

  const deleteClient = async (id: string) => {
    mutateAsync({
      type: ACTION_TYPES.DELETE,
      id,
    });
  };

  return {
    // QuickActions
    actions,

    // New Client
    showNewClientInputs,
    setShowNewClientInputs,
    newClientInfo,
    setNewClientInfo,
    saveClient,

    // Editing tools
    showEditingTools,
    setShowEditingTools,

    // Edit existing client
    showEditClient,
    setShowEditClient,
    editClientInfo,
    setEditClientInfo,
    editClient,

    //Loading
    isLoading,
    isFetching,
    isPending,

    // Errors
    clientsError,

    // Data
    clients,

    // Fn
    refetchClients,
    deleteClient,
  };
};

export default useClients;
