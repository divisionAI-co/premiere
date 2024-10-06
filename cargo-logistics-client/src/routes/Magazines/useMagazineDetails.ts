import { useContext, useEffect, useMemo, useState } from "react";
import { Context } from "../../context";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ACTION_TYPES } from "./useMagazines";
import { EnqueueSnackbar } from "notistack";
import { formatPalletesData } from "../../routes/Bancali/useBancali";

export enum Types {
  TEXT = "text",
  SELECTION = "selection",
  DATE = "date",
}

export const positionTypes = [
  {
    label: "Area Libera a forfait",
    value: "Area Libera a forfait",
  },
  {
    label: "Area Libera comune",
    value: "Area Libera comune",
  },
  {
    label: "Area organizzata",
    value: "Area organizzata",
  },
];

export enum EmptyOption {
  value = "NO ADIACENTE"
}

const useMagazineDetails = (
  enqueueSnackbar: EnqueueSnackbar,
  magazziniId?: string
) => {
  const actions = [
    {
      label: "Indietro",
      onClick: () => {
        navigate("/magazzini");
      },
    },
    {
      label: "Nuova Posizione",
      onClick: () => {
        setFormFields({});
        setIsModifying(false);
        setShowInputs(true);
        // alert('Functionality temporary disabled')
        setSelectedRow(undefined)
      },
      isDependentOnRowSelect: false,
    },
    {
      label: "Modifica Selezionata",
      onClick: () => {
        if (
          positions[selectedRow]?.pallet.length > 0 &&
          positions[selectedRow]?.type === "Area Libera a forfait"
        ) {
          enqueueSnackbar(
            "Non puoi cambiare questa posizione perché contiene un bancale",
            { variant: "info" }
          );
          setIsModifying(false);
          setShowInputs(false);
          return;
        }
        const prefferedClient = clients?.find(
          (el) => el.label === positions[selectedRow].prefferedClient
        );
        const clientToInvoice = clients?.find(
          (el) => el.label === positions[selectedRow].clientToInvoice
        );
        selectedRow?.toString() &&
          setFormFields({
            [editFields.corsia]: positions[selectedRow].code.split("-")[0],
            [editFields.campata]: positions[selectedRow].code.split("-")[1],
            [editFields.posto]: positions[selectedRow].code.split("-")[2],
            [editFields.note]: positions[selectedRow].note,
            [editFields.type]: positionTypes.find(
              (el) => el.value === positions[selectedRow].type
            ),
            [editFields.mqEffective]: positions[selectedRow].mqEffective,
            [editFields.mqBillable]: positions[selectedRow].mqBillable,
            [editFields.prefferedClient]: {
              label: prefferedClient?.label,
              value: prefferedClient?.id,
              name: prefferedClient?.label,
            },
            [editFields.clientToInvoice]: {
              label: clientToInvoice?.label,
              value: clientToInvoice?.id,
              name: clientToInvoice?.label,
            },
            [editFields.cdc]: positions[selectedRow].cdc,
            [editFields.monthlyCost]: positions[selectedRow].monthlyCost,
            [editFields.rightNeighbour]: {
              value: positions[selectedRow].rightNeighbour ? positions[selectedRow].rightNeighbour : EmptyOption.value,
              label: positions[selectedRow].rightNeighbour ? positions[selectedRow].rightNeighbour : EmptyOption.value,
            },
            [editFields.leftNeighbour]: {
              value: positions[selectedRow].leftNeighbour ? positions[selectedRow].leftNeighbour : EmptyOption.value,
              label: positions[selectedRow].leftNeighbour ? positions[selectedRow].leftNeighbour : EmptyOption.value,
            },
          });
        setIsModifying(true);
        setShowInputs(true);
      },
      // onClick: () => alert('Functionality temporary disabled'),
      isDependentOnRowSelect: true,
    },
    {
      label: "Elimina Selezionata",
      onClick: () => {
        selectedRow?.toString() &&
          setShowConfirmationModal?.({
            status: true,
            type: "warning",
            text: `Sicuro di voler cancellare la posizione ${positions[selectedRow].code}?`,
            onContinue: () => {
              deletePosition();
            },
            onCancel: () => {},
          });
      },
      // onClick: () => alert('Functionality temporary disabled'),
      isDependentOnRowSelect: true,
    },
  ];
  const columns = [
    {
      label: "Im",
      key: "images",
    },
    {
      label: "N",
      key: "note",
    },
    {
      label: "T",
      key: "type",
    },
    {
      label: "Codice",
      key: "code",
    },
    {
      label: "Cliente Pref.",
      key: "prefferedClient",
    },
    {
      label: "Contiene",
      key: "pallet",
      key2: "code",
    },
    {
      label: "Cliente Fatt.",
      key: "clientToInvoice",
    },
    {
      label: "CDC",
      key: "cdc",
    },
    {
      label: "Prop.",
      key: "pallet",
      key2: "companyName",
    },
    {
      label: "Dip.",
      key: "pallet",
      key2: "departmentName",
    },
    {
      label: "MQE",
      key: "mqEffective",
    },
    {
      label: "MQF",
      key: "mqBillable",
    },
    {
      label: "Costo",
      key: "monthlyCost",
    },
  ];

  const editFields = {
    corsia: "corsia",
    campata: "campata",
    posto: "posto",
    note: "note",
    type: "type",
    mqEffective: "mqEffective",
    mqBillable: "mqBillable",
    prefferedClient: "prefferedClient",
    clientToInvoice: "clientToInvoice",
    cdc: "cdc",
    monthlyCost: "monthlyCost",
    rightNeighbour: "rightNeighbour",
    leftNeighbour: "leftNeighbour",
  };
  const [leftValue, setLeftValue] = useState<string | null>("");
  const [rightValue, setRightValue] = useState<string | null>("");

  const navigate = useNavigate();

  const { setShowConfirmationModal } = useContext(Context);

  const [selectedRow, setSelectedRow] = useState<number | undefined>();

  const [showInputs, setShowInputs] = useState(false);
  const [formFields, setFormFields] = useState<{
    corsia?: string;
    campata?: string;
    posto?: string;
    note?: string;
    type?: string;
    mqEffective?: string;
    mqBillable?: string;
    prefferedClient?: string;
    clientToInvoice?: string;
    cdc?: string;
    monthlyCost?: string;
    rightNeighbour?: string | null;
    leftNeighbour?: string | null;
  }>({});

  const [files, setFiles] = useState([]);

  const [isModifying, setIsModifying] = useState(false);

  const handleFileChanges = (files) => {
    setFiles(files);
  };

  const handleEditInputChange = (e: {
    target: { name: string; value: string; id?: string };
  }) => {
    const { name, value } = e.target;

    setFormFields((prev) => {
      if (name === 'corsia' || name === 'campata') {
        return {
          ...prev,
          [name]: value,
          leftNeighbour: null,
          rightNeighbour: null,
        };
      }

      return {
        ...prev,
        [name]: value,
      };
    });
  };

  const {
    data: positions,
    refetch: refetchPositions,
    isFetching: isLoadingDetails,
    error: detailsError,
  } = useQuery({
    queryKey: ["magazineDetails"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/locations`, {
          params: {
            warehouseId: magazziniId,
          },
        });

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map(
            (item: {
              id: string;
              coordinates: string;
              note?: string;
              type: string;
              mqEffective: string;
              mqBillable: string;
              prefferedClient: string;
              clientToInvoice: string;
              cdc: string;
              monthlyCost: string;
              rightNeighbour: string;
              leftNeighbour: string;
              isLocationFull: boolean;
              pallet: Array<{
                id: string;
                code: string;
                dimension: string;
                department: {
                  name: string | null;
                };
                company: {
                  name: string | null;
                };
                locationNeighbour: {
                  free: string,
                }
              }>;
            }) => {
              // Transform the pallet array to only include code and dimension
              const palletInfo = item?.pallet?.map((p) => ({
                id: p.id,
                code: p.code,
                dimension: p.dimension,
                departmentName: p.department?.name || "",
                companyName: p.company?.name || "",
                free: p.locationNeighbour.free,
              }));
              // Change image link below and add note field, from BE
              let prefferedClient = null;
              let clientToInvoice = null;
              if (item.prefferedClient) {
                prefferedClient = clients?.find(
                  (el) => el.id === item.prefferedClient
                );
              }
              if (item.clientToInvoice) {
                clientToInvoice = clients?.find(
                  (el) => el.id === item.clientToInvoice
                );
              }
              return {
                id: item.id,
                code: item.coordinates,
                images:
                  item?.file?.map((it) => {
                    return {
                      ...it,
                      content: it.path
                        ? `${process.env.REACT_URI}/uploads/${it.path}`
                        : null,
                    };
                  }) || [],
                image: item?.images?.[0] || "",
                note: item.note ?? "",
                type: item.type,
                mqEffective: item.mqEffective,
                mqBillable: item.mqBillable,
                prefferedClient: prefferedClient?.label || "",
                clientToInvoice: clientToInvoice?.label || "",
                cdc: item.cdc,
                monthlyCost: item.monthlyCost,
                pallet: palletInfo,
                rightNeighbour: item.rightNeighbour,
                leftNeighbour: item.leftNeighbour,
                isLocationFull: item.isLocationFull,
              };
            }
          )
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            // @ts-expect-error-error
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to get current positions`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const { data: pallets, refetch: refetchPallets } = useQuery({
    queryKey: ["pallets"],
    queryFn: async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_URI}/api/pallets`,
          {
            params: {
              pageSize: 100000,
            },
          }
        );
        return formatPalletesData(response);
      } catch (error: any) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di ottenere bancali`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });
  const { data: clients } = useQuery({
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

  const { data: rightNeighbours, refetch: refetchRightNeighbours } = useQuery({
    queryKey: ["rightneighbours"],
    queryFn: async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_URI}/api/location/neighbours`,
          {
            params: {
              pageSize: 100000,
              warehouseId: magazziniId,
              count: leftValue ? "2" : "1",
              neighbourPosition: "right",
              exclude: leftValue || "",
              coordinates: formFields.corsia?.concat(`-${formFields.campata}`)
            },
          }
        );
        return response.data;
      } catch (error) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di ottenere posizione`,
          { variant: "error" }
        );
        return error;
      }
    },
    enabled: false,
  });

  const { data: leftNeighbours, refetch: refetchLeftNeighbours } = useQuery({
    queryKey: ["leftneighbours"],
    queryFn: async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_URI}/api/location/neighbours`,
          {
            params: {
              pageSize: 100000,
              warehouseId: magazziniId,
              count: rightValue ? "2" : "1",
              neighbourPosition: "left",
              exclude: rightValue || "",
              coordinates: formFields.corsia?.concat(`-${formFields.campata}`)
            },
          }
        );
        return response.data;
      } catch (error) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di ottenere posizione`,
          { variant: "error" }
        );
        return error;
      }
    },
    enabled: false,
  });

  const { data: locationNeighbours, refetch: refetchLocationNeighbours } =
    useQuery({
      queryKey: ["locationNeighbours", positions?.[selectedRow]],
      queryFn: async () => {
        try {
          if (selectedRow === undefined || !positions[selectedRow]) return;
          const response = await axios.get(
            `${process.env.REACT_URI}/api/neighbours`,
            {
              params: {
                id: positions[selectedRow!]?.id,
                warehouseId: magazziniId,
                rightNeighbour: positions[selectedRow!]?.rightNeighbour,
                leftNeighbour: positions[selectedRow!]?.leftNeighbour,
              },
            }
          );
          return response.data;
        } catch (error) {
          enqueueSnackbar(
            (error?.response?.data ||
              error?.message ||
              "Qualcosa è andato storto") +
              ` | Tentare di ottenere location neighbours`,
            { variant: "error" }
          );
          return error;
        }
      },
      // enabled: false,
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
            const formData = new FormData();

            files.forEach((file) => {
              formData.append("files", file);
            });

            const res = await axios.post(
              `${process.env.REACT_URI}/api/locations/add`,
              data
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=location&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }
            refetchPositions();
            setSelectedRow(undefined);
            setShowInputs(false);
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") + ` | Trying to add position`,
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
              `${process.env.REACT_URI}/api/locations/${id}`,
              data
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=location&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }
            refetchPositions();
            setShowInputs(false);
            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") +
                ` | Trying to edit position ${id}`,
              {
                variant: "error",
              }
            );
            return error;
          }
        }
        case ACTION_TYPES.DELETE: {
          try {
            await axios.delete(`${process.env.REACT_URI}/api/locations/${id}`, {
              params: {
                warehouseId: magazziniId,
              },
            });

            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Qualcosa è andato storto") +
                ` | Trying to delete position ${id}`,
              {
                variant: "error",
              }
            );
            return error;
          } finally {
            refetchPositions();
          }
        }
      }
    },
  });

  const checkPositionFormat = (
    corsia: string | undefined,
    campata: string | undefined,
    posto: string | undefined
  ) => {
    if (!corsia || !campata || !posto) {
      return false;
    }
    if (corsia.length === 1) {
      corsia = `0${corsia}`;
    }
    if (campata.length === 1) {
      campata = `000${campata}`;
    }
    if (posto.length === 1) {
      posto = `00${posto}`;
    }
    if (campata.length === 2) {
      campata = `00${campata}`;
    }
    if (campata.length === 3) {
      campata = `0${campata}`;
    }
    if (posto.length === 2) {
      posto = `0${posto}`;
    }
    return `${corsia}-${campata}-${posto}`;
  };

  const rightNeighbour = formFields?.rightNeighbour?.value !== EmptyOption.value ? formFields?.rightNeighbour?.value : null
  const leftNeighbour = formFields?.leftNeighbour?.value !== EmptyOption.value ? formFields?.leftNeighbour?.value : null

  const addNewPosition = () => {
    const coordinates = checkPositionFormat(
      formFields.corsia,
      formFields.campata,
      formFields.posto
    );
    if (!coordinates) {
      enqueueSnackbar("Formato posizione non valido", {
        variant: "error",
      });
      return;
    }
    const prefferedClient = clients?.find(
      (el) => el.id === formFields.prefferedClient?.value?.trim()
    );
    const clientToInvoice = clients?.find(
      (el) => el.id === formFields.clientToInvoice?.value?.trim()
    );
    mutate({
      type: ACTION_TYPES.ADD,
      data: {
        coordinates: coordinates,
        warehouseId: magazziniId,
        note: formFields.note,
        type: formFields.type.value,
        mqEffective:
          formFields.type.value === positionTypes[2].value
            ? "1"
            : formFields.mqEffective,
        mqBillable: formFields.mqBillable,
        prefferedClient: prefferedClient?.id,
        clientToInvoice: clientToInvoice?.id,
        cdc: formFields.cdc,
        monthlyCost: formFields.monthlyCost,
        rightNeighbour: rightNeighbour,
        leftNeighbour: leftNeighbour,
        // isLocationFull: false,
      },
    });
  };

  const editPosition = (id: string) => {
    if (!id) {
      return;
    }
    const coordinates = checkPositionFormat(
      formFields.corsia,
      formFields.campata,
      formFields.posto
    );
    if (!coordinates) {
      enqueueSnackbar("Formato posizione non valido", {
        variant: "error",
      });
      return;
    }
    const prefferedClient = clients?.find(
      (el) => el.id === formFields.prefferedClient?.value?.trim()
    );
    const clientToInvoice = clients?.find(
      (el) => el.id === formFields.clientToInvoice?.value?.trim()
    );
    mutate({
      type: ACTION_TYPES.EDIT,
      data: {
        coordinates: coordinates,
        warehouseId: magazziniId,
        note: formFields.note,
        type: formFields.type.value,
        mqEffective:
          formFields.type.value === positionTypes[2].value
            ? "1"
            : formFields.mqEffective,
        mqBillable: formFields.mqBillable,
        prefferedClient: prefferedClient?.id,
        clientToInvoice: clientToInvoice?.id,
        cdc: formFields.cdc,
        monthlyCost: formFields?.monthlyCost?.toString(),
        rightNeighbour: rightNeighbour,
        leftNeighbour: leftNeighbour,

        fileIds: files.filter((el) => el.id).map((it) => it.id),
      },
      id: id,
    });
  };

  const deletePosition = () => {
    mutate({
      type: ACTION_TYPES.DELETE,
      id: positions[selectedRow!].id,
    });
  };

  function handleLeftNeighbourSelect() {
    if (rightValue || (formFields.corsia && formFields.campata)) {
      refetchLeftNeighbours();
      // Array.isArray(locationNeighbours) ? locationNeighbours.filter((el: any) => el.coordinates !== rightValue) : ""
    }
  }

  function handleRightNeighbourSelect() {
    if (leftValue || (formFields.corsia && formFields.campata)) {
      refetchRightNeighbours();
      // Array.isArray(locationNeighbours) ? locationNeighbours.filter((el: any) => el.coordinates !== leftValue) : ""
    }
  }

  const leftOptions = [{ label: EmptyOption.value, value: EmptyOption.value }];
  if (Array.isArray(locationNeighbours)) {
    leftOptions.push(
      ...locationNeighbours?.map((el: any) => ({
        label: el?.coordinates,
        value: el?.coordinates,
      }))
    );
  }
  if (Array.isArray(leftNeighbours?.validNeighbours)) {
    leftOptions.push(
      ...leftNeighbours?.validNeighbours
        .filter(
          (el: any) => el.coordinates !== positions?.[selectedRow!]?.code
        )
        .map((el: any) => ({
          label: el?.coordinates,
          value: el?.coordinates,
        }))
    );
  }

  const rightOptions = [{ label: EmptyOption.value, value: EmptyOption.value }];
  if (Array.isArray(locationNeighbours)) {
    rightOptions.push(
      ...locationNeighbours?.map((el: any) => ({
        label: el?.coordinates,
        value: el?.coordinates,
      }))
    );
  }
  if (Array.isArray(rightNeighbours?.validNeighbours)) {
    rightOptions.push(
      ...rightNeighbours?.validNeighbours
        .filter(
          (el: any) => el?.coordinates !== positions?.[selectedRow!]?.code
        )
        .map((el: any) => ({
          label: el?.coordinates,
          value: el?.coordinates,
        }))
    );
  }

  const formFieldsBase = useMemo(
    () => [
      {
        label: "CORSIA",
        name: editFields.corsia,
        value: formFields[editFields.corsia] || "",
        type: Types.TEXT,
        required: false,
        pattern: "^[A-Za-z0-9]{0,2}$",
      },
      {
        label: "CAMPATA",
        name: editFields.campata,
        value: formFields[editFields.campata] || "",
        type: Types.TEXT,
        required: false,
        pattern: "^[A-Za-z0-9]{0,4}$",
      },
      {
        label: "POSTO",
        name: editFields.posto,
        value: formFields[editFields.posto] || "",
        type: Types.TEXT,
        required: false,
        pattern: "^[A-Za-z0-9]{0,3}$",
      },
      {
        label: "DIVIDER",
        name: "TIPO",
      },
      {
        label: "TIPO",
        name: editFields.type,
        value: formFields[editFields.type] || "",
        type: Types.SELECTION,
        required: false,
        options: positionTypes,
      },
      {
        label: "Cliente Preferenziale",
        name: editFields.prefferedClient,
        value: formFields[editFields.prefferedClient],
        type: Types.SELECTION,
        required: false,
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
        label: "Adiacente Posizione Sinestra",
        name: editFields.leftNeighbour,
        value: formFields[editFields.leftNeighbour],
        type: Types.SELECTION,
        required: false,
        options: leftOptions,
        onFocus: handleLeftNeighbourSelect,
      },
      {
        label: "Adiacente Posizione Destra",
        name: editFields.rightNeighbour,
        value: formFields[editFields.rightNeighbour],
        type: Types.SELECTION,
        required: false,
        options: rightOptions,
        onFocus: handleRightNeighbourSelect,
      },
      {
        label: "MQ EFFETTIVA",
        name: editFields.mqEffective,
        value: formFields[editFields.mqEffective],
        type: Types.TEXT,
        required: true,
        pattern: "^[0-9]{0,5}$",
      },
      {
        label: "MQ FATTURABILE",
        name: editFields.mqBillable,
        value: formFields[editFields.mqBillable],
        type: Types.TEXT,
        required: true,
        pattern: "^[0-9]{0,5}$",
      },
      {
        label: "DIVIDER",
        name: "FATTURAZIONE",
      },
      {
        label: "CLIENTE DA FATTURARE",
        name: editFields.clientToInvoice,
        value: formFields[editFields.clientToInvoice],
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
        label: "CDC",
        name: editFields.cdc,
        value: formFields[editFields.cdc],
        type: Types.TEXT,
        pattern: "^[A-Za-z0-9]{0,12}$",
      },
      {
        label: "Costo mensile",
        name: editFields.monthlyCost,
        value: formFields[editFields.monthlyCost],
        type: Types.TEXT,
        pattern: "^[0-9]{0,6}$",
        required: true,
      },
      {
        label: "NOTE",
        name: editFields.note,
        value: formFields[editFields.note] || "",
        type: Types.TEXT,
        required: false,
      },
    ],
    [
      clients,
      positions,
      formFields,
      leftNeighbours?.validNeighbours,
      rightNeighbours?.validNeighbours,
      rightValue,
      leftValue,
    ]
  );

  return {
    // QuickActions
    actions,
    // Data
    positions,
    columns,
    clients,

    selectedRow,
    setSelectedRow,
    setLeftValue,
    setRightValue,

    showInputs,
    setShowInputs,
    isModifying,

    formFields,
    editFields,

    handleEditInputChange,

    // Actions
    addNewPosition,
    editPosition,

    // Loading
    isLoadingDetails,

    // Error
    detailsError,

    // Retry
    refetchPositions,

    handleFileChanges,
    formFieldsBase,
    pallets,
  };
};

export default useMagazineDetails;
