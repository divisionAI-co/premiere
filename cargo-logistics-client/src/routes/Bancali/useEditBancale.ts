import { useMutation, useQuery } from "@tanstack/react-query";
import { ACTION_TYPES } from "../Magazines/useMagazines";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { MagazineType } from "../Magazines";
import { EnqueueSnackbar } from "notistack";
import { positionTypes } from "../../routes/Magazines/useMagazineDetails";
import { calculateMqEffective } from "./helper";

export enum Types {
  TEXT = "text",
  SELECTION = "selection",
  DATE = "date",
}

const useEditBancale = ({
  magazines,
  pallet,
  onSave,
  enqueueSnackbar,
}: {
  magazines: MagazineType[];
  pallet: any;
  onSave: () => void;
  enqueueSnackbar: EnqueueSnackbar;
}) => {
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

  const [formValues, setFormValues] = useState({
    id: pallet?.id || "",
    code: pallet?.code || "",
    date: pallet?.date || "",
    magazine: {
      label: pallet?.warehouseName || "",
      value: pallet?.warehouseId || "",
    },
    aisle: {
      label: pallet?.aisle || "",
      value: pallet?.aisle || "",
    },
    position: {
      label: pallet?.position || "",
      value: pallet?.position || "",
    },
    post: {
      label: pallet?.post || "",
      value: pallet?.post || "",
    },
    dimension:
      pallet?.dimension == "2"
        ? {
            label: "Standard",
            value: "STANDARD",
          }
        : {
            label: "Fuori Misura",
            value: "FUORI_MISURA",
          },
    mq: pallet?.dimension || "",
    note: pallet?.note || "",
    cdc: pallet?.cdc || "",
    mqEffective: pallet?.mqEffective || "",
    mqBillable: pallet?.mqBillable || "",
    client: {
      label: pallet?.company || "",
      value: pallet?.clientId
    },
    department: {
      label: pallet?.department || "",
      value: pallet?.departmentId
    },
    type: {
      label: pallet?.type,
      value: pallet?.type
    }
  });

  const { data: departments, refetch: refetchDepartments } = useQuery({
    queryKey: ["departments", formValues.client.value],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: formValues.client.value || "",
            },
          }
        );

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map(
            (it: { name: string; departmentName: string }) => {
              it.departmentName = it.name;
              return {
                value: it.id,
                label: it.name,
              };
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


  const [files, setFiles] = useState<Blob[]>([]);
  const fieldNames = {
    code: "code",
    date: "date",
    magazine: "magazine",
    aisle: "aisle",
    position: "position",
    post: "post",
    dimension: "dimension",
    mq: "mq",
    note: "note",
    client: "client",
    cdc: "cdc",
    department: "department",
    mqEffective: "mqEffective",
    mqBillable: "mqBillable",
    type: "type",
  };

  const handleFilesChanges = (e: Blob[]) => {
    setFiles(e);
  };

  const paramCoordinates = pallet && `${pallet.aisle}-${pallet.position}-${pallet.post}`
  const mqEffectiveValue = calculateMqEffective(formValues)
  const companyIdValue = formValues.type.value === 'Area Libera a forfait' ?  formValues.client.value : '';
  const cdcValue = formValues.type.value === 'Area Libera a forfait' ? formValues.cdc : '';

  const { data: locations, refetch: refetchLocations } = useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      try {
        if (!formValues.magazine.value) {
          return [];
        }
        const res = await axios.get(`${process.env.REACT_URI}/api/locations/available`, {
          params: {
            warehouseId: formValues.magazine.value,
            mqEffective: mqEffectiveValue,
            type: formValues.type.value,
            companyId: companyIdValue,
            cdc: cdcValue,
            coordinates: paramCoordinates
          },
        });
        return res?.data?.data;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            " | Tentare di ottenere posizioni disponibili",
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  useEffect(() => {
    refetchLocations();
  }, [formValues.magazine, formValues.client, formValues.cdc, formValues.type, formValues.mqEffective]);

  const createTreeFromLocations = (coordinates: string[]) => {
    const availableCoordinates: any = {};
    Array.isArray(coordinates) &&
      coordinates?.forEach((element) => {
        const [first, second, third] = element.split("-");

        if (!availableCoordinates[first]) {
          availableCoordinates[first] = {};
        }

        if (!availableCoordinates[first][second]) {
          availableCoordinates[first][second] = [];
        }

        if (!availableCoordinates[first][second].includes(third)) {
          availableCoordinates[first][second].push(third);
        }
      });
    return availableCoordinates;
  };

  const [coordinates, setCoordinates] = useState({});

  useEffect(() => {
    const arrayOfCoordinates: any = [];
    const coordinates = `${pallet.aisle}-${pallet.position}-${pallet.post}`;
    let filteredCoordinates: any = [];

    Array.isArray(locations) &&
      locations?.forEach((el: { name: string }) => {
        arrayOfCoordinates.push(el.name);
      });

      if (
        formValues?.type?.label !== pallet.type || 
        (formValues?.type?.label === "Area Libera a forfait" && 
          (formValues?.cdc !== pallet.cdc || formValues?.client?.value !== pallet?.clientId)) || 
          (formValues?.mqEffective !== pallet.mqEffective)
      ) {
        if (formValues?.type?.label === "Area Libera a forfait") {
          setFormValues((prev) => ({
            ...prev,
            [fieldNames.aisle]: "",
            [fieldNames.position]: "",
            [fieldNames.post]: "",
          }));
        }

      filteredCoordinates = arrayOfCoordinates.filter(
        (coord: string) => coord !== coordinates
      );
      setCoordinates(createTreeFromLocations(filteredCoordinates));
    } else {
      setCoordinates(createTreeFromLocations(arrayOfCoordinates));
    }
  }, [locations, formValues.cdc, formValues.client.value, formValues.type, formValues?.mqEffective, pallet.mqEffective, pallet.cdc, pallet.clientId ]);

  const handleBlur = async () => {
    if (formValues.mqEffective && formValues.magazine) {
      try {
        refetchLocations();
        // Reset fields
        setFormValues(prevValues => ({
          ...prevValues,
          [fieldNames.aisle]: { value: '' },
          [fieldNames.position]: { value: '' },
          [fieldNames.post]: { value: '' },
        }));
      } catch (error) {
        console.error('Error fetching coordinates:', error);
      }
    }
  };

  const fields = useMemo(
    () => [
      {
        label: "CODICE",
        name: fieldNames.code,
        value: formValues[fieldNames.code],
        type: Types.TEXT,
        pattern: "^[A-Za-z0-9]{0,8}$",
        required: false,
      },
      {
        label: "DATA CREAZIONE",
        name: fieldNames.date,
        value: formValues[fieldNames.date],
        type: Types.DATE,
        pattern: "^[0-9]{0,2}/?[0-9]{0,2}/?[0-9]{0,4}$",
        required: true,
      },
      {
        label: "DIMENSIONE",
        name: fieldNames.dimension,
        value: formValues[fieldNames.dimension],
        type: Types.SELECTION,
        required: true,
        options: [
          {
            label: "Standard",
            value: "STANDARD",
          },
          {
            label: "Fuori Misura",
            value: "FUORI_MISURA",
          },
        ],
      },
      {
        label: "MQ EFFETTIVA",
        name: fieldNames.mqEffective,
        value: formValues[fieldNames.mqEffective],
        type: Types.TEXT,
        required: true,
        // pattern: "^[1-2](\.[0-9]+)?|3(\.0*)?$"
        onBlur: handleBlur,
      },
      {
        label: "MQ FATTURABILE",
        name: fieldNames.mqBillable,
        value: formValues[fieldNames.mqBillable],
        type: Types.TEXT,
        required: true,
      },
      {
        label: "NOTE",
        name: fieldNames.note,
        value: formValues[fieldNames.note],
        type: Types.TEXT,
      },
      {
        label: "DIVIDER",
        name: "CONTENTUTO",
      },
      {
        label: "CLIENTE",
        name: fieldNames.client,
        value: formValues[fieldNames.client],
        type: Types.SELECTION,
        required: true,
        options:
          Array.isArray(clients) &&
          clients?.map((el: { label: string; name: string; id: string }) => {
            return {
              label: el.label,
              value: el.id,
            };
          }),
      },
      {
        label: "DEPARTMENT",
        name: fieldNames.department,
        value: formValues[fieldNames.department],
        options: departments || [],
        type: Types.SELECTION,
        dependsOn: fieldNames.client,
        required: true,
      },
      {
        label: "CDC",
        name: fieldNames.cdc,
        value: formValues[fieldNames.cdc],
        type: Types.TEXT,
        pattern: "^[A-Za-z0-9]{0,12}$",
      },
      {
        label: "DIVIDER",
        name: "POSIZIONE",
      },
      {
        label: "TIPO",
        name: fieldNames.type,
        value: formValues[fieldNames.type],
        type: Types.SELECTION,
        required: true,
        options: positionTypes
      },
      {
        label: "MAGAZZINO",
        name: fieldNames.magazine,
        value: formValues[fieldNames.magazine],
        type: Types.SELECTION,
        required: true,
        options:
          Array.isArray(magazines) &&
          magazines?.map((el: { label: string; name: string; id: string }) => {
            return {
              label: el.name,
              value: el.id,
            };
          }),
      },
      {
        label: "CORSIA",
        name: fieldNames.aisle,
        value: formValues[fieldNames.aisle],
        type: Types.SELECTION,
        required: true,
        options:
          Object.keys(coordinates)?.map((it) => ({ label: it, value: it })) ??
          [],
        dependsOn: fieldNames.magazine
      },
      {
        label: "CAMPATA",
        name: fieldNames.position,
        value: formValues[fieldNames.position],
        type: Types.SELECTION,
        required: true,
        options: Object.keys(coordinates[formValues.aisle.value] || {})?.map(
          (it) => ({
            label: it,
            value: it,
          })
        ),
        dependsOn: fieldNames.aisle
      },
      {
        label: "POSTO",
        name: fieldNames.post,
        value: formValues[fieldNames.post],
        type: Types.SELECTION,
        required: true,
        options:
          coordinates[formValues.aisle.value]?.[formValues.position.value]?.map(
            (it) => ({ label: it, value: it })
          ) ?? [],
        dependsOn: fieldNames.position
      },

      // {
      //   label: "MQ",
      //   name: fieldNames.mq,
      //   value: formValues[fieldNames.dimension],
      //   type: Types.TEXT,
      //   required: true,
      // },
    ],
    [formValues, clients, departments, magazines, coordinates]
  );

  useEffect(() => {
    const dimensionValue = formValues[fieldNames.dimension]?.value || "";
    setFormValues((prev) => ({
      ...prev,
      [fieldNames.mq]:
        dimensionValue === "STANDARD"
          ? "2"
          : dimensionValue === "FUORI_MISURA"
          ? "4"
          : "",
      [fieldNames.mqEffective]:
        dimensionValue === "STANDARD"
          ? "1"
          : dimensionValue === "FUORI_MISURA"
          ? "2"
          : "",
      [fieldNames.mqBillable]:
        dimensionValue === "STANDARD"
          ? "2"
          : dimensionValue === "FUORI_MISURA"
          ? "4"
          : "",
    }));
    // Everytime the dimension changes
  }, [formValues[fieldNames.dimension]]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.name == fieldNames.dimension) {
      setFormValues((prev) => ({
        ...prev,
        [e.target.name]: e.target.value,
        [fieldNames.mq]:
          e.target.value.value == "STANDARD"
            ? "2"
            : e.target.value.value == "FUORI_MISURA"
            ? "4"
            : "",
      }));
    } else {
      setFormValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    }
  };

  const { mutate } = useMutation({
    mutationFn: async ({
      type,
      id,
      data,
    }: {
      type: ACTION_TYPES;
      id?: string;
      data?: any;
    }) => {
      switch (type) {
        case ACTION_TYPES.ADD: {
          try {
            const formData = new FormData();

            files.forEach((file) => {
              formData.append("files", file);
            });

            const res = await axios.post(
              `${process.env.REACT_URI}/api/pallets/add`,
              {
                ...data,
              }
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=pallet&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }

            onSave();
            refetchLocations();
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                error?.message ||
                "Qualcosa è andato storto") +
                " | Tentativo di aggiungere il bancalo",
              {
                variant: "error",
              }
            );
            return error;
          }
        }
        case ACTION_TYPES.EDIT: {
          try {
            const formData = new FormData();

            files
              .filter((el) => !el.isPrefilled)
              .forEach((file) => {
                formData.append("files", file);
              });

              const res = await axios.patch(
              `${process.env.REACT_URI}/api/pallets/${data.id}`,
              {
                ...data.modifiedPallet,
              }
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=pallet&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }

            onSave();
            refetchLocations();
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                error?.message ||
                "Qualcosa è andato storto") +
                " | Tentativo di modificare il bancalo",
              {
                variant: "error",
              }
            );
            return error;
          }
        }
      }
    },
  });

  const editPallet = () => {
    const locationId = locations?.filter(
      (el) =>
        el.name ==
        `${formValues.aisle.label}-${formValues.position.label}-${formValues.post.label}`
    );

    const data = {
      id: formValues.id,
      modifiedPallet: {
        locationId: locationId[0]?.positionId1,
        locationNeighbourId: locationId[0]?.id,
        dimension:
          formValues.dimension.value == "STANDARD" ? "2" : formValues.mq,
        isOccupiedBySingleObject:
          formValues.dimension.value == "STANDARD" ? true : false,
        code: formValues.code ? formValues.code : "",
        createdAt: formValues.date ? formValues.date : "",
        note: formValues.note ? formValues.note : "",
        fileIds: files.filter((el) => el.id).map((it) => it.id),
        clientId: formValues.client.value ? formValues.client.value : "",
        cdc: formValues.cdc ? formValues.cdc : "",
        mqEffective: formValues.mqEffective ? formValues.mqEffective : "",
        mqBillable: formValues.mqBillable ? formValues.mqBillable : "",
        departmentId: formValues.department.value ? formValues.department.value : "",
      },
    };
    mutate({
      type: ACTION_TYPES.EDIT,
      data,
    });
  };
  const onCancel = () => {
    setFormValues({
      id: pallet?.id || "",
      code: pallet?.code || "",
      date: pallet?.date || "",
      magazine: {
        label: pallet?.warehouseName || "",
        value: pallet?.warehouseId || "",
      },
      aisle: {
        label: pallet?.aisle || "",
        value: pallet?.aisle || "",
      },
      position: {
        label: pallet?.position || "",
        value: pallet?.position || "",
      },
      post: {
        label: pallet?.post || "",
        value: pallet?.post || "",
      },
      dimension:
        pallet?.dimension == "2"
          ? {
              label: "Standard",
              value: "STANDARD",
            }
          : {
              label: "Fuori Misura",
              value: "FUORI_MISURA",
            },
      mq: pallet?.dimension || "",
      note: pallet?.note || "",
      cdc: pallet?.cdc || "",
      mqEffective: pallet?.mqEffective || "",
      mqBillable: pallet?.mqBillable || "",
      client: {
        label: pallet.company,
        value: pallet.clientId,
      },
      department: {
        label: pallet.department,
        value: pallet?.departmentId,
      },
      type: {
        label: pallet.type,
        value: pallet.type
      }
    });
    refetchLocations();
  };
  return {
    fields,
    formValues,
    fieldNames,
    editPallet,
    onCancel,
    handleInputChange,
    handleFilesChanges,
    refetchDepartments,
  };
};

export default useEditBancale;