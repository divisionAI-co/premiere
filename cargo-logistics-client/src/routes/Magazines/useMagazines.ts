import { EnqueueSnackbar } from "notistack";
import { useContext, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Context } from "../../context";

export enum ACTION_TYPES {
  ADD = "ADD",
  DELETE = "DELETE",
  EDIT = "EDIT",
  EDIT_LOCATION = "EDIT_LOCATION",
}

const useMagazines = (enqueueSnackbar: EnqueueSnackbar) => {
  const [showNewMagazineForm, setShowNewMagazineForm] = useState(false);
  const [newMagazineInfo, setNewMagazineInfo] = useState("");
  const [showEditingTools, setShowEditingTools] = useState(false);
  const [showEditMagazine, setShowEditMagazine] = useState({
    status: false,
    row: 0,
  });
  const [editMagazineInfo, setEditMagazineInfo] = useState("");
  const { setShowConfirmationModal } = useContext(Context);

  const {
    data: magazines,
    refetch: refetchMagazines,
    error: errorMagazines,
    isFetching: isMagazinesLoading,
  } = useQuery({
    queryKey: ["magazines"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`);

        return res.data.data.map((item: { name: string; label: string }) => {
          item.label = item.name;
          return item;
        });
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to get magazines`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate } = useMutation({
    mutationFn: async ({ type, id }: { type: ACTION_TYPES; id?: string }) => {
      switch (type) {
        case ACTION_TYPES.ADD: {
          try {
            await axios.post(`${process.env.REACT_URI}/api/warehouses/add`, {
              name: newMagazineInfo,
            });

            await refetchMagazines();
            setShowNewMagazineForm(false);
            setNewMagazineInfo("");
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") +
                ` | Trying to add add new magazine`,
              {
                variant: "error",
              }
            );
            return error;
          }
        }
        case ACTION_TYPES.EDIT: {
          try {
            await axios.patch(`${process.env.REACT_URI}/api/warehouses/${id}`, {
              name: editMagazineInfo,
              // isExternalSupplier: false,
            });

            await refetchMagazines();
            setShowEditMagazine({ status: false, row: 0 });
            setNewMagazineInfo("");
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") +
                ` | Trying to add edit magazine ${id}`,
              {
                variant: "error",
              }
            );
            return error;
          }
        }
        case ACTION_TYPES.DELETE: {
          try {
            await axios.delete(`${process.env.REACT_URI}/api/warehouses/${id}`);

            await refetchMagazines();
            setShowEditingTools(false);
            return true;
          } catch (error) {
            setShowConfirmationModal?.({
              status: true,
              type: "error",
              text: `Non puoi cancellare il magazzino!`,
              onContinue: () => {
                setShowEditMagazine((prev) => ({
                  ...prev,
                  status: false,
                }));
              },
            });
          }
        }
      }
    },
  });

  const addNewMagazine = () => {
    mutate({ type: ACTION_TYPES.ADD });
  };

  const deleteMagazine = (id: string) => {
    mutate({ type: ACTION_TYPES.DELETE, id });
  };

  const editMagazine = (id: string) => {
    mutate({ type: ACTION_TYPES.EDIT, id });
  };

  const actions = [
    {
      label: "Nuovo Magazzino",
      onClick: () => {
        setShowNewMagazineForm(true);
      },
    },
    {
      label: "Modifica lista",
      onClick: () => {
        setShowEditingTools(!showEditingTools);
      },
    },
  ];

  return {
    // QuickActions
    actions,

    // Data
    magazines,

    // Handle adding new magazine
    showNewMagazineForm,
    setShowNewMagazineForm,
    newMagazineInfo,
    setNewMagazineInfo,

    // Handle show edit tools and editing magazine
    showEditingTools,
    showEditMagazine,
    setShowEditMagazine,
    editMagazineInfo,
    setEditMagazineInfo,

    // Loading
    isMagazinesLoading,

    // Error
    errorMagazines,

    // Actions
    addNewMagazine,
    deleteMagazine,
    editMagazine,

    // Retry
    refetchMagazines,
  };
};

export default useMagazines;
