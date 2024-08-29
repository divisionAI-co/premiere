import { useMutation, useQuery } from "@tanstack/react-query";
import { ACTION_TYPES } from "../Magazines/useMagazines";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { MagazineType } from "../Magazines";
import { EnqueueSnackbar } from "notistack";
import useBancali from "./useBancali";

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
  const { data: departments, refetch: refetchDepartments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      if (formValues[fieldNames.client].value.length > 1 === false) return [];
      const client = formValues[fieldNames.client];
      const clientId = clients?.find((el) => el.id === client.value.trim())?.id;
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: clientId || "",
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
      label: clients?.find((x) => x.id === pallet?.clientId)?.label,
      value: clients?.find((x) => x.id === pallet?.clientId)?.id,
    },
    department: {
      label: departments?.find((x) => {
        const dep = x.value === pallet?.departmentId;
        return x.value === pallet?.departmentId;
      })?.label,
      value: pallet?.departmentId,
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
  };

  const handleFilesChanges = (e: Blob[]) => {
    setFiles(e);
  };
  const { data: locations, refetch: refetchLocations } = useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      try {
        if (!formValues.magazine.value) {
          return;
        }
        const res = await axios.get(`${process.env.REACT_URI}/api/locations`, {
          params: {
            warehouseId: formValues.magazine.value,
            // available: true,
            showJollyLocations: true,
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

  // const { data: pallets, refetch: refetchPallets } = useQuery({
  //   queryKey: ["pallets"],
  //   queryFn: async () => {
  //     try {
  //       const response = await axios.get(
  //         `${process.env.REACT_URI}/api/pallets`,
  //         {
  //           params: {
  //             pageSize: 100000,
  //           },
  //         }
  //       );
  //       return response;
  //     } catch (error: any) {
  //       enqueueSnackbar(
  //         (error?.response?.data ||
  //           error?.message ||
  //           "Qualcosa è andato storto") + ` | Tentare di ottenere bancali`,
  //         {
  //           variant: "error",
  //         }
  //       );
  //       return error;
  //     }
  //   },
  // });

  // console.log('pallets', pallets)

  // const handleFullLocation = async (newLocationId: any, palletId: any) => {
  //   console.log('new location', newLocationId)
  //   const pallet = pallets.filter((el) => el.id = palletId)
  //   const oldLocationId = pallets.locationId

  //   console.log('pallet', pallet)
  //   console.log('old location id', oldLocationId)

  //   const location = locations.filter((el) => el.id === oldLocationId)
  //   console.log(location);

  //   if (location) {
  //     if (location.isLocationFull) {
  //       const updatedLocation = {
  //         ...location,
  //         isLocationFull: false,
  //       };
  
  //       try {
  //         // const res = await axios.patch(
  //         //   `${process.env.REACT_URI}/api/locations/${locationId}`,
  //         //   updatedLocation
  //         // );
  //         console.log('Location updated successfully:', updatedLocation);
  //       } catch (error) {
  //         console.error('Error updating location:', error);
  //       }
  //     }
  //   } else {
  //     console.log('Location not found');
  //   }
  // };
  
  useEffect(() => {
    refetchLocations();
  }, [formValues.magazine]);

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

    Array.isArray(locations) &&
      locations?.forEach((el: { coordinates: string }) => {
        arrayOfCoordinates.push(el.coordinates);
      });
    arrayOfCoordinates.push(
      formValues.aisle.value +
        "-" +
        formValues.position.value +
        "-" +
        formValues.post.value
    );
    setCoordinates(createTreeFromLocations(arrayOfCoordinates));
  }, [locations]);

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
        options:
          Array.isArray(departments) &&
          departments?.map(
            (el: { label: string; name: string; id: string }) => {
              return {
                label: el.label,
                value: el.value,
              };
            }
          ),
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

  // const dimensionIndex = fields.findIndex(
  //   (it) => it.name == fieldNames.dimension
  // );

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
            // handleFullLocation(data.modifiedPallet.locationId, data.id)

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
        el.coordinates ==
        `${formValues.aisle.label}-${formValues.position.label}-${formValues.post.label}`
    );

    const clientId = clients?.find(
      (x) => x.id === formValues.client.value.trim()
    ).id;
    const data = {
      id: formValues.id,
      modifiedPallet: {
        locationId: locationId[0]?.id,
        dimension:
          formValues.dimension.value == "STANDARD" ? "2" : formValues.mq,
        isOccupiedBySingleObject:
          formValues.dimension.value == "STANDARD" ? true : false,
        code: formValues.code ? formValues.code : "",
        createdAt: formValues.date ? formValues.date : "",
        note: formValues.note ? formValues.note : "",
        fileIds: files.filter((el) => el.id).map((it) => it.id),
        clientId: clientId,
        cdc: formValues.cdc ? formValues.cdc : "",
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
        label: clients?.find((x) => x.id === pallet?.clientId)?.label,
        value: clients?.find((x) => x.id === pallet?.clientId)?.label,
        id: pallet?.clientId || "",
      },
      department: {
        label: "",
        value: pallet?.departmentId || "",
      },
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
