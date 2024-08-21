import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { INPUT_TYPES } from "../../enum";
import { EnqueueSnackbar } from "notistack";

const useClientDetails = (
  clientId: string,
  enqueueSnackbar: EnqueueSnackbar
) => {
  const navigate = useNavigate();

  const actions = [
    {
      label: "Indietro",
      onClick: () => {
        navigate("/clients");
      },
    },
    {
      label: "Nuovo Dipartimento",
      onClick: () => {
        setModifyDepartment({
          status: true,
          newInput: true,
        });
      },
    },
    {
      label: "Modifica Dipartimento",
      onClick: () => {
        setModifyDepartment({
          status: true,
          newInput: false,
        });
      },
    },
    {
      label: "Nuova Destinazione",
      onClick: () => {
        setModifyMagazine({
          status: true,
          newInput: true,
        });
      },
    },
    {
      label: "Modifica Destinazioni",
      onClick: () => {
        setModifyMagazine({
          status: true,
          newInput: false,
        });
      },
    },
    {
      label: "Nuovo Utente",
      onClick: () => {
        setModifyUser({
          status: true,
          newInput: true,
        });
      },
    },
    {
      label: "Modifica Utenti",
      onClick: () => {
        setModifyUser({
          status: true,
          newInput: false,
        });
      },
    },
  ];

  const [modifyDepartment, setModifyDepartment] = useState({
    status: false,
    newInput: true,
  });
  const [modifyMagazine, setModifyMagazine] = useState({
    status: false,
    newInput: true,
  });

  const [modifyUser, setModifyUser] = useState({
    status: false,
    newInput: true,
  });

  const [editInfo, setEditInfo] = useState({
    department: {
      departmentName: "",
    },
    magazine: {
      locationName: "",
      streetName: "",
      postCode: "",
      locality: "",
      province: "",
      country: "",
    },
    user: {
      userName: "",
      email: "",
      password: "",
      departments: "",
    },
  });

  const {
    data: client,
    error: errorClient,
    isFetching: isClientLoading,
    refetch: retryClient,
  } = useQuery({
    queryKey: ["client"],
    queryFn: async () => {
      const res = await axios.get(
        `${process.env.REACT_URI}/api/clientCompanies/${clientId}`
      );

      return res?.data;
    },
  });

  const {
    data: departments,
    refetch: refetchDepartments,
    error: errorDepartments,
    isFetching: isDepartmentsLoading,
  } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: clientId,
            },
          }
        );

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map(
            (it: { name: string; departmentName: string }) => {
              it.departmentName = it.name;
              return it;
            }
          )
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to fetch departments",
          {
            variant: "error",
          }
        );
      }
    },
  });

  const {
    data: magazines,
    refetch: refetchMagazines,
    error: errorMagazines,
    isFetching: isMagazinesLoading,
  } = useQuery({
    queryKey: ["magazines"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`, {
          params: {
            clientCompanyId: clientId,
          },
        });

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((it: { name: string; locationName: string }) => {
            it.locationName = it.name;
            return it;
          })
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to fetch magazines",
          {
            variant: "error",
          }
        );
      }
    },
  });

  const {
    data: users,
    refetch: refetchUsers,
    error: errorUsers,
    isFetching: isUsersLoading,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/users`, {
          params: {
            clientCompanyId: clientId,
          },
        });

        Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((it: { name: string; locationName: string }) => {
            it.locationName = it.name;
            return it;
          });

        const mappedResponse = res?.data?.data?.map(
          (user: {
            username: string;
            company: string;
            id: string;
            department: Array<any>;
            email: string;
            role: string;
          }) => {
            return {
              userName: user.username,
              departments: user.department,
              id: user.id,
              email: user.email,
              userType: user.role,
            };
          }
        );

        return mappedResponse;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to fetch users",
          {
            variant: "error",
          }
        );
      }
    },
  });

  // Magazine

  const { mutate: addMagazine } = useMutation({
    mutationKey: ["warehouse"],
    mutationFn: async () => {
      try {
        const res = await axios.post(
          `${process.env.REACT_URI}/api/warehouses/add`,
          {
            name: editInfo.magazine.locationName,
            clientCompanyId: clientId,
            streetName: editInfo.magazine.streetName,
            postCode: editInfo.magazine.postCode,
            locality: editInfo.magazine.locality,
            province: editInfo.magazine.province,
            country: editInfo.magazine.country,
          }
        );
        setModifyMagazine(() => ({ newInput: true, status: false }));
        refetchMagazines();
        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to add new magazine",
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: editMagazine } = useMutation({
    mutationKey: ["magazines"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.patch(
          `${process.env.REACT_URI}/api/warehouses/${id}`,
          {
            name: editInfo.magazine.locationName,
            streetName: editInfo.magazine.streetName,
            postCode: editInfo.magazine.postCode,
            locality: editInfo.magazine.locality,
            province: editInfo.magazine.province,
            country: editInfo.magazine.country,
          }
        );
        setModifyMagazine(() => ({ newInput: true, status: false }));
        refetchMagazines();
        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add edit magazine ${id}`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: deleteMagazine } = useMutation({
    mutationKey: ["magazine"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.delete(
          `${process.env.REACT_URI}/api/warehouses/${id}`
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add delete magazine ${id}`,
          {
            variant: "error",
          }
        );
      } finally {
        setModifyMagazine(() => ({ newInput: true, status: false }));
        refetchMagazines();
      }
    },
  });

  // Department

  const { mutate: addDepartment } = useMutation({
    mutationKey: ["department"],
    mutationFn: async () => {
      try {
        const res = await axios.post(
          `${process.env.REACT_URI}/api/departments/add`,
          {
            name: editInfo.department.departmentName,
            clientCompanyId: clientId,
          }
        );

        refetchDepartments();
        setModifyDepartment((prev) => ({ ...prev, status: false }));
        setModifyDepartment({ newInput: true, status: false });
        refetchDepartments();
        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to add add new department`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: editDepartment } = useMutation({
    mutationKey: ["department"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.patch(
          `${process.env.REACT_URI}/api/departments/${id}`,
          {
            name: editInfo.department.departmentName,
          }
        );
        setModifyDepartment({ newInput: true, status: false });
        refetchDepartments();
        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add edit department ${id}`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: deleteDepartment } = useMutation({
    mutationKey: ["department"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.delete(
          `${process.env.REACT_URI}/api/departments/${id}`
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add delete department ${id}`,
          {
            variant: "error",
          }
        );
      } finally {
        setModifyDepartment({ newInput: true, status: false });
        refetchDepartments();
      }
    },
  });

  // Users

  const { mutate: addUser } = useMutation({
    mutationKey: ["users"],
    mutationFn: async () => {
      try {
        const res = await axios.post(`${process.env.REACT_URI}/api/users/add`, {
          username: editInfo.user.userName,
          email: editInfo.user.email,
          password: editInfo.user.password,
          role: "CLIENT",
          departmentIds: Array.isArray(editInfo.user.departments)
            ? editInfo.user.departments.map((el) => el.value)
            : [],
          companyId: clientId,
        });

        setModifyUser({ newInput: true, status: false });
        refetchUsers();
        return res?.data;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to add new User`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: editUser } = useMutation({
    mutationKey: ["users"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.patch(
          `${process.env.REACT_URI}/api/users/${id}`,
          {
            username: editInfo.user.userName,
            email: editInfo.user.email,
            password: editInfo.user.password,
            role: "CLIENT",
            departmentIds: Array.isArray(editInfo.user.departments)
              ? editInfo.user.departments.map((el) => el.value)
              : [],
          }
        );
        setModifyUser(() => ({ newInput: true, status: false }));
        refetchUsers();
        return res?.data;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add edit magazine ${id}`,
          {
            variant: "error",
          }
        );
      }
    },
  });

  const { mutate: deleteUser } = useMutation({
    mutationKey: ["users"],
    mutationFn: async (id: string) => {
      try {
        const res = await axios.delete(
          `${process.env.REACT_URI}/api/users/${id}`
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to add delete magazine ${id}`,
          {
            variant: "error",
          }
        );
      } finally {
        setModifyUser(() => ({ newInput: true, status: false }));
        refetchUsers();
      }
    },
  });

  const departmentInputs = [
    {
      name: "departmentName",
      label: "NOME DIPARTIMENTO",
      type: INPUT_TYPES.INPUT,
      required: true,
    },
  ];

  const magazineInputs = [
    {
      name: "locationName",
      label: "NOME",
      type: INPUT_TYPES.INPUT,
      required: true,
    },
    {
      name: "streetName",
      label: "VIA",
      type: INPUT_TYPES.INPUT,
      required: false,
    },
    {
      name: "postCode",
      label: "CAP",
      type: INPUT_TYPES.INPUT,
      required: false,
    },
    {
      name: "locality",
      label: "LOCALITA'",
      type: INPUT_TYPES.INPUT,
      required: false,
    },
    {
      name: "province",
      label: "PROVINCIA",
      type: INPUT_TYPES.INPUT,
      required: false,
    },
    {
      name: "country",
      label: "NAZIONE",
      type: INPUT_TYPES.INPUT,
      required: false,
    },
  ];

  const userInputs = [
    {
      name: "userName",
      label: "NOME UTENTE",
      type: INPUT_TYPES.INPUT,
      required: true,
    },
    {
      name: "email",
      label: "EMAIL",
      type: INPUT_TYPES.INPUT,
      inputType: "email",
      required: true,
    },
    {
      name: "password",
      label: "PASSWORD",
      type: INPUT_TYPES.INPUT,
      inputType: "password",
      required: true,
    },
    {
      name: "departments",
      label: "DIPARTIMENTI ABILITATI",
      type: INPUT_TYPES.CHECK_BOX,
      options: departments?.map(
        (item: { departmentName: string; id: string }) => ({
          label: item.departmentName,
          value: item.id,
        })
      ),
    },
  ];

  const hideDepartmentInputs = () => {
    setModifyDepartment({
      status: false,
      newInput: true,
    });
  };

  const hideMagazineInputs = () => {
    setModifyMagazine({
      status: false,
      newInput: true,
    });
  };

  const hideUserInputs = () => {
    setModifyUser({
      status: false,
      newInput: true,
    });
  };

  return {
    // QuickActions
    actions,

    // Data
    client,
    users,
    magazines,
    departments,

    // Inputs
    departmentInputs,
    userInputs,
    magazineInputs,

    // Keeps track of the values selected
    setEditInfo,

    // Keep track of row and showing of the inputs
    modifyDepartment,
    modifyMagazine,
    modifyUser,
    hideDepartmentInputs,
    hideMagazineInputs,
    hideUserInputs,

    // CRUD Department
    addDepartment,
    editDepartment,
    deleteDepartment,

    // CRUD Magazines
    addMagazine,
    editMagazine,
    deleteMagazine,

    // CRUD User
    addUser,
    editUser,
    deleteUser,

    // Errors
    errorClient,
    errorDepartments,
    errorMagazines,
    errorUsers,

    // Loading
    isClientLoading,
    isDepartmentsLoading,
    isMagazinesLoading,
    isUsersLoading,

    // Retries
    retryClient,
    refetchDepartments,
    refetchMagazines,
    refetchUsers,
  };
};

export default useClientDetails;
