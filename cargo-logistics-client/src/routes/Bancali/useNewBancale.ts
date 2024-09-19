import { useMutation, useQuery } from "@tanstack/react-query";
import { ACTION_TYPES } from "../Magazines/useMagazines";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { MagazineType } from "../Magazines";
import { EnqueueSnackbar } from "notistack";
import { formatPalletesData } from "./useBancali";
import { checkIfPositionHasEnoughSpace } from "./helper";

export enum Types {
  TEXT = "text",
  SELECTION = "selection",
  DATE = "date",
  INPUT = "INPUT",
}

const initialFormSate = {
  name: "",
  code: "",
  date: "",
  magazine: "",
  aisle: "",
  position: "",
  post: "",
  mq: "",
  mqEffective: "",
  mqBillable: "",
  dimension: "",
  note: "",
  client: "",
  cdc: "",
  department: "",
};

const useNewBancale = ({
  magazines,
  onSave,
  enqueueSnackbar,
}: {
  magazines: MagazineType[];
  onSave: () => void;
  enqueueSnackbar: EnqueueSnackbar;
}) => {
  const [formValues, setFormValues] = useState(initialFormSate);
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
    mqEffective: "mqEffective",
    mqBillable: "mqBillable",
    note: "note",
    client: "client",
    cdc: "cdc",
    department: "department",
  };

  const handleFilesChanges = (e: Blob[]) => {
    setFiles(e);
  };

  // const { data: locations, refetch: refetchLocations } = useQuery({
  //   queryKey: ["locations"],
  //   queryFn: async () => {
  //     try {
  //       if (!formValues.magazine.value) {
  //         return [];
  //       }
  //       const res = await axios.get(`${process.env.REACT_URI}/api/locations`, {
  //         params: {
  //           warehouseId: formValues.magazine.value,
  //           // available: true,
  //           showJollyLocations: true,
  //         },
  //       });
  //       const data = res?.data?.data.filter((x) => !x.isLocationFull);
  //       return res?.data?.data.filter((x) => !x.isLocationFull);
  //     } catch (error) {
  //       enqueueSnackbar(
  //         // @ts-expect-error-error
  //         (error?.response?.data ||
  //           error?.message ||
  //           "Qualcosa è andato storto") +
  //           " | Tentare di ottenere posizioni disponibili",
  //         {
  //           variant: "error",
  //         }
  //       );
  //       return error;
  //     }
  //   },
  // });

  const calculateMqEffective = () => {
    if(Number(formValues.mqEffective) > 0 && Number(formValues.mqEffective) <= 1) {
      return 1;
    } else if (
      Number(formValues.mqEffective) > 1 &&
      Number(formValues.mqEffective) <= 2
    ) {
      return 2;
    } else if(Number(formValues.mqEffective) > 2 && Number(formValues.mqEffective) <= 3) {
      return 3;
    } else 
      return Number(formValues.mqEffective);
  }

  const { data: locations, refetch: refetchLocations } = useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      try {
        if (!formValues.magazine.value) {
          return [];
        }
        const res = await axios.get(
          `${process.env.REACT_URI}/api/locations/free`,
          {
            params: {
              warehouseId: formValues.magazine.value,
              mqEffective: calculateMqEffective(),
              showJollyLocations: true,
              free: true,
              // companyId: formValues.client.value,
              // departmentId: formValues.department.value,
              // cdc: formValues.cdc,
            },
          }
        );
        const data = res?.data?.data.filter((x) => !x.isLocationFull);
        return res?.data?.data.filter((x) => !x.isLocationFull);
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
  }, [formValues.magazine]);

  const createTreeFromLocations = (coordinates: string[]) => {
    const availableCoordinates = {};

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

  const [coordinates, setCoordinates] = useState({});

  useEffect(() => {
    const arrayOfCoordinates: any = [];

    Array.isArray(locations) &&
      locations?.forEach((el: { name: string }) => {
        arrayOfCoordinates.push(el.name);
      });

    setCoordinates(createTreeFromLocations(arrayOfCoordinates));
  }, [locations]);

  const { data: departments = [], refetch: refetchDepartments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      if (!formValues[fieldNames.client]) return [];

      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: formValues[fieldNames.client].value,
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
        // pattern: "^[1-2](\.[0-9]+)?|3(\.0*)?$",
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
        value: fieldNames[fieldNames.client],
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
        value: fieldNames[fieldNames.department],
        options: departments || [],
        type: Types.SELECTION,
        dependsOn: fieldNames.client,
      },
      {
        label: "CDC",
        name: fieldNames.cdc,
        value: fieldNames[fieldNames.cdc],
        type: Types.TEXT,
        pattern: "^[A-Za-z0-9]{0,12}$",
      },
      {
        label: "DIVIDER",
        name: "POSIZIONE",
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
        dependsOn: fieldNames.magazine,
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
        dependsOn: fieldNames.aisle,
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
        dependsOn: fieldNames.position,
      },
    ],
    [
      magazines,
      coordinates,
      formValues.aisle.value,
      formValues.position.value,
      formValues[fieldNames.dimension],
      formValues[fieldNames.client],
      departments,
      clients,
    ]
  );

  const dimensionIndex = fields.findIndex(
    (it) => it.name == fieldNames.dimension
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
    setFormValues((prev) => ({ ...prev, [e.target?.name]: e.target.value }));
  };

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
                " | Tentativo di aggiungere bancalo",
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

  const addPallet = async () => {
    const {
      aisle,
      position,
      post,
      client,
      mqEffective,
      mq,
      mqBillable,
      note,
      code,
      date,
      cdc,
      department,
      dimension,
    } = formValues;

    const selectedLocation = locations?.find(
      (el) => el.name === `${aisle.label}-${position.label}-${post.label}`
    );

    // const locationCdc = selectedLocation?.cdc || "";
    // const shouldCreateBancale =
    //   selectedLocation?.clientToInvoice === clientId && locationCdc === cdc;

    // if (
    //   !shouldCreateBancale &&
    //   selectedLocation.type === "Area Libera a forfait"
    // ) {
    //   return enqueueSnackbar("Cannot create bancale", { variant: "info" });
    // }

    const data = {
      locationId: selectedLocation?.positionId1,
      dimension: mq,
      mqEffective,
      mqBillable,
      note,
      code,
      createdAt: date,
      isOccupiedBySingleObject: dimension?.value === "2",
      fileIds: files.filter((el) => el.id).map((it) => it.id),
      cdc,
      clientId: client?.value,
      departmentId: department?.value,
      locationNeighbourId: selectedLocation?.id,
    };

    mutate({ type: ACTION_TYPES.ADD, data });
  };

  return {
    fields,
    formValues,
    fieldNames,
    addPallet,
    // refetchPallets,
    setFormValues,
    handleInputChange,
    handleFilesChanges,
    refetchDepartments,
  };
};

export default useNewBancale;
