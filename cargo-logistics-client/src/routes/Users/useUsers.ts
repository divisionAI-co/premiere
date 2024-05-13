import { useCallback, useContext, useEffect, useState } from "react";
import { ACTION_TYPES, OptionType, UserTypes, userTypeOptions } from "../../enum";
import { Context } from "../../context";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { FieldTypes } from "../../components/core/RenderInput";
import { EnqueueSnackbar } from "notistack";
import _ from "lodash";

const useUsers = (enqueueSnackbar: EnqueueSnackbar) => {
  const { setShowConfirmationModal } = useContext(Context);

  const fieldNames = {
    name: "name",
    email: "email",
    userType: "userType",
    clients: "clients",
  };

  const [showUtilsColumn, setShowUtilsColumn] = useState<{
    status: boolean;
    state: "NEW" | "EDIT" | "VISUALIZE";
  }>({
    status: false,
    state: "VISUALIZE",
  });

  const [selectedUserId, setSelectedUserId] = useState();

  const [formValues, setFormValues] = useState<{
    name?: string;
    email?: string;
    userType?: OptionType[];
    clients?: string[];
  }>({
    name: "",
    email: "",
    userType: [
      {
        label: "",
        value: "",
      },
    ],
    clients: ["", ""],
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/clientCompanies`
        );

        return res?.data?.data;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            " | Trying to fetch clients",
          {
            variant: "error",
          }
        );
      }
    },
  });

  const userInputs = [
    {
      fieldName: fieldNames.name,
      label: "Nome Utente",
      fieldType: FieldTypes.INPUT,
      required: true,
    },
    {
      fieldName: fieldNames.email,
      label: "EMAIL",
      fieldType: FieldTypes.INPUT,
      required: true,
    },
    {
      fieldName: fieldNames.userType,
      label: "TIPO UTENTE",
      fieldType: FieldTypes.CHECKBOX,
      isInputRadio: true,
      options: userTypeOptions,
    },
    {
      fieldName: fieldNames.clients,
      label: "CLIENTI ABILITATI",
      fieldType: FieldTypes.CHECKBOX,
      options: [
        { label: "Tutti", value: "all", shouldSelectAll: true },
        ...(Array.isArray(clients) && clients
          ? clients.map((it: { name: string; id: string }) => ({
              label: it.name,
              value: it.id,
            }))
          : []),
      ],
    },
  ];

  const {
    data: users,
    isFetching: isLoadingUsers,
    error: isErrorUsers,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/users`);

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((item: { name: string; username: string }) => ({
            ...item,
            name: item.username,
          }))
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            " | Trying to fetch users",
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate } = useMutation({
    mutationFn: async ({
      type,
      id,
      data,
    }: {
      type: ACTION_TYPES;
      id?: string;
      data?: object;
    }) => {
      switch (type) {
        case ACTION_TYPES.ADD: {
          try {
            const res = await axios.post(
              `${process.env.REACT_URI}/api/users/add`,
              {
                ...data,
              }
            );
            refetchUsers();
            setShowUtilsColumn((prev) => ({ ...prev, status: false }));
            setFormValues({});
            return res.data;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") + " | Trying to add new user",
              {
                variant: "error",
              }
            );
            return;
          }
        }
        case ACTION_TYPES.EDIT: {
          try {
            const res = await axios.patch(
              `${process.env.REACT_URI}/api/users/${id}`,
              {
                ...data,
              }
            );
            refetchUsers();
            refetchUsers();
            setShowUtilsColumn((prev) => ({ ...prev, status: false }));
            setFormValues({});
            return res.data;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") + ` | Trying to edit user ${id}`,
              {
                variant: "error",
              }
            );
            return;
          }
        }
        case ACTION_TYPES.DELETE: {
          try {
            await axios.delete(`${process.env.REACT_URI}/api/users/${id}`);

            refetchUsers();
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") + ` | Trying to delete user ${id}`,
              {
                variant: "error",
              }
            );
            return;
          }
        }
      }
    },
  });

  const saveUser = () => {
    const isClientsArrayEmpty = _.every(formValues?.clients, _.isEmpty);

    const data = {
      username: formValues.name,
      // @ts-expect-error-err
      role: formValues?.userType[0]?.value,
      email: formValues.email,
      clientCompanyIds: isClientsArrayEmpty
        ? null
        : ((formValues?.clients || [])
            // @ts-expect-error-err
            .map(({ value }) => {
              if (value === "all") {
                return undefined;
              }
              return value;
            })
            .filter(Boolean) as string[]),
    };
    mutate({ type: ACTION_TYPES.ADD, data });
  };

  const editUser = (id: string) => {
    const data = {
      username: formValues.name,
      // @ts-expect-error-err
      role: formValues?.userType[0]?.value,
      email: formValues.email,
      clientCompanyIds: (formValues?.clients || [])
        // @ts-expect-error-err
        .map(({ value }) => {
          if (value === "all") {
            return undefined;
          }
          return value;
        })
        .filter(Boolean) as string[],
    };
    mutate({ type: ACTION_TYPES.EDIT, id, data });
  };

  const deleteUser = () => {
    if (selectedUserId) {
      mutate({ type: ACTION_TYPES.DELETE, id: selectedUserId });
    }
  };

  const showEditForm = () => {
    const filteredUser = users?.find(
      (item: { id: string }) => item.id === selectedUserId
    );
    
    const selectedOption = userTypeOptions?.filter((item) => item.value === filteredUser.role) 

    filteredUser.userType = selectedOption ?? {
      label: '',
      value: ''
    };

    filteredUser.clients = filteredUser.company;
    setFormValues(filteredUser);
    setShowUtilsColumn(() => ({
      status: true,
      state: "EDIT",
    }));
  };

  useEffect(() => {
    if (selectedUserId && showUtilsColumn.state === "EDIT") {
      showEditForm();
    }
  }, [selectedUserId]);

  const actions = [
    {
      label: "Nuovo",
      onClick: () => {
        setFormValues({
          name: "",
          email: "",
          userType: [
            {
              label: "COWORKER",
              value: "COWORKER",
            },
          ],
          clients: [
            {
              label: "Tutti",
              value: "all",
            },
            ...clients.map((it: { name: string; id: string }) => ({
              label: it.name,
              value: it.id,
            })),
          ],
        });
        setShowUtilsColumn(() => ({
          status: true,
          state: "NEW",
        }));
      },
    },
    {
      label: "Modifica selezionato",
      onClick: () => {
        if (selectedUserId) {
          showEditForm();
        }
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Elimina selezionato",
      onClick: () => {
        setShowConfirmationModal?.({
          status: true,
          type: "warning",
          text: `Sei sicuro di voler eliminare la utente ${
            // @ts-expect-error-err
            users.find((user) => user.id == selectedUserId).name
          }?`,
          onContinue: () => {
            deleteUser();
          },
          onCancel: () => {},
        });
      },
      isDependentOnRowSelect: true,
    },
  ];

  return {
    // QuickActions
    actions,

    // Data
    users,

    // Used to show the edit buttons
    showUtilsColumn,
    setShowUtilsColumn,

    // Handle form creation and change
    formValues,
    setFormValues,
    fieldNames,
    userInputs,
    handleInputChange,

    // Keep track of selected user
    selectedUserId,
    setSelectedUserId,

    // Modify user
    editUser,
    saveUser,

    // Loading
    isLoadingUsers,

    // Error
    isErrorUsers,

    // Retry
    refetchUsers,
  };
};

export default useUsers;
