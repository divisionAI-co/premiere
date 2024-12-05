import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { FieldTypes } from "../../components/core/RenderInput";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios, { all } from "axios";
import { ACTION_TYPES, QuantityType } from "../../enum";
import { EnqueueSnackbar } from "notistack";
import { Context } from "../../context";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { addAllOptions, addExternalSupplier } from "../../helpers";
import { createPallet } from "../../helpers/index";
import { format } from "date-fns";

const useObjectDetails = (
  id: string,
  enqueueSnackbar: EnqueueSnackbar,
  navigate: (val: string) => void
) => {
  const { setShowConfirmationModal } = useContext(Context);

  const [selectedObject, setSelectedObject] = useState({});
  const [isModifyingType, setIsModifyingType] = useState(false);
  const [showSeparate, setShowSeparate] = useState(false);

  const [isModifyingObject, setIsModifyingObject] = useState(false);
  const [typeFiles, setTypeFiles] = useState<Blob[]>([]);
  const [objectFiles, setObjectFiles] = useState<Blob[]>([]);
  const barcode1 = useRef(null);
  const barcode2 = useRef(null);

  const handleTypeFilesChange = (e: Blob[]) => {
    setTypeFiles(e);
  };

  const handleObjectTypeFilesChange = (e: Blob[]) => {
    setObjectFiles(e);
  };

  const deleteObject = () => {
    objectMutate({
      action: ACTION_TYPES.DELETE,
      data: {},
      id: id,
    });
  };

  const deleteType = () => {
    mutate({
      action: ACTION_TYPES.DELETE,
      data: {},
    });
  };

  const {
    data: typeDetails,
    isFetching: isLoadingTypeDetails,
    error: typeDetailsError,
    refetch: refetchTypeObjects,
  } = useQuery({
    queryKey: ["typeDetails", id],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/storageObjectTypes/${id}`
        );
        
        const unifiedStorageObjects = [
          ...(res?.data?.storageObject?.map((el) => ({
            ...el,
            entryDate: el?.entryDate
              ? moment(el?.entryDate).format("DD/MM/YYYY")
              : el?.entryDate,
            updatedAt: el?.updatedAt
              ? moment(el?.updatedAt).format("DD/MM/YYYY")
              : el?.updatedAt,
            lastMovementDate: el?.lastMovementDate
              ? moment(el?.lastMovementDate).format("DD/MM/YYYY")
              : el?.lastMovementDate,
            pallet: createPallet(el.pallet),
            images:
              el.file?.map((it) => ({
                ...it,
                content: it?.path
                  ? `${process.env.REACT_URI}/uploads/${it.path}`
                  : undefined,
              })) || [],
          })) || []),
          ...(res?.data?.clientStorageObject?.map((el) => ({
            ...el,
            entryDate: el?.entryDate
              ? moment(el?.entryDate).format("DD/MM/YYYY")
              : el?.entryDate,
            updatedAt: el?.updatedAt
              ? moment(el?.updatedAt).format("DD/MM/YYYY")
              : el?.updatedAt,
            lastMovementDate: el?.lastMovementDate
            ? format(new Date(el?.lastMovementDate), "dd/MM/yyyy") : el?.lastMovementDate,
          })) || []),
        ];
  
        // Sort the unified array by name
        const sortedUnifiedStorageObjects = unifiedStorageObjects.sort(
          (a, b) => (a?.name > b?.name ? -1 : 1)
        );
  
        const mappedResponse = {
          label: res?.data?.name,
          id: res?.data?.id,
          eanCode: res?.data?.eanCode,
          images:
            res?.data?.file?.map((it) => ({
              ...it,
              content: `${process.env.REACT_URI}/uploads/${it.path}`,
            })) || [],
          dimensions: res?.data?.dimensions,
          description: res?.data?.description,
          quantityType: [
            {
              label:
                res?.data?.quantityType === "MULTIPLE" ? "Multiplo" : "Singolo",
              value: res?.data?.quantityType,
            },
          ],
          storageObjects: sortedUnifiedStorageObjects, // Merged storageObjects
        };
  
        return mappedResponse;
      } catch (error) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to get objects",
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });  
  
  const typeActions = [
    {
      label: "Modifica",
      id: "modify",
      onClick: () => {
        setShowObjectInputs(false);
        setTypeInputValues(typeDetails);
        setShowTypeInputs(true);
        setIsModifyingType(true);
      },
    },
    {
      label: "Nuovo Tipo",
      id: "nuovo",
      onClick: () => {
        setShowObjectInputs(false);
        setTypeFiles([]);
        setTypeInputValues(initialTypeInputValues);
        setShowTypeInputs(true);
        setIsModifyingType(false);
      },
    },
    {
      label: "Cancella",
      id: "cancella",
      onClick: () => {
        id &&
          setShowConfirmationModal?.({
            status: true,
            type: "warning",
            text: `Sei sicuto di voler cancellate il tipo di oggetto?`,
            onContinue: deleteType,
            onCancel: () => {},
          });
      },
    },
  ];
  const objectActions = [
    {
      label: "Modifica",
      onClick: () => {
        setShowTypeInputs(false);
        setObjectInputValues({
          ...selectedObject,
          entryDate: selectedObject?.entryDate,
          magazine: {
            label: selectedObject?.pallet
              ? selectedObject?.pallet?.location?.warehouse?.name
              : selectedObject?.warehouse?.name,
            value: selectedObject?.pallet
              ? selectedObject?.pallet?.location?.warehouse?.id
              : selectedObject?.warehouse?.id,
          },
          note: selectedObject?.note,
          company: {
            label: selectedObject?.department?.clientCompany?.name,
            value: selectedObject?.department?.clientCompany?.id,
          },
          origin: {
            label: selectedObject?.origin,
            value: selectedObject?.origin,
          },
          state: {
            label: selectedObject?.state,
            value: selectedObject?.state,
          },
          department: {
            label: selectedObject?.department?.name,
            value: selectedObject?.department?.id,
          },
          pallet: {
            label: selectedObject?.pallet?.code,
            value: selectedObject?.pallet?.id,
          },
          reserved: {
            label: selectedObject?.reserved,
            value: selectedObject?.reserved,
          },
        });
        setShowObjectInputs(true);
        setIsModifyingObject(true);
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Nuovo Oggetto",
      onClick: () => {
        setShowTypeInputs(false);
        setObjectInputValues({});
        setShowObjectInputs(true);
        setIsModifyingObject(false);
        setSelectedObject({});
      },
    },
    {
      label: "Cancella",
      onClick: () => {
        selectedObject?.id &&
          setShowConfirmationModal?.({
            status: true,
            type: "warning",
            text: `sei sicuro di voler cancellate l’istanza ${selectedObject?.name} del tipo di oggetto ${selectedObject.description}?`,
            onContinue: deleteObject,
            onCancel: () => {},
          });
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Separa",
      onClick: () => {
        setShowObjectInputs(false);
        setIsModifyingObject(false);
        setIsModifyingType(false);
        setShowSeparate(true);
      },
      isDependentOnRowSelect: true,
    },
  ];

  const [showBarCode, setShowBarCode] = useState({
    typeBarcode: false,
    objectBarcode: false,
  });

  const initialTypeInputValues = {
    dimensions: "",
    description: "",
    quantityType: [
      {
        label: "Singolo",
        value: QuantityType.SINGLE,
      },
    ],
  };

  const [showTypeInputs, setShowTypeInputs] = useState(false);
  const [typeInputValues, setTypeInputValues] = useState(
    initialTypeInputValues
  );
  const reservedObjects = [
    { label: "Sì", value: "Sì" },
    { label: "No", value: "No" },
    { label: "Non compilato", value: "Non compilato" },
  ];

  const [showObjectInputs, setShowObjectInputs] = useState(false);
  const [objectInputValues, setObjectInputValues] = useState({
    id: "",
    images: [],
    description: "",
    contactPerson: "-",
    reserved: reservedObjects[2].value,
  });

  useEffect(() => {
    if (barcode1.current && barcode2.current) {
      printBarcodes(barcode1.current, barcode2.current);
    } else if (!showBarCode.objectBarcode && barcode1.current) {
      printBarcodes(barcode1.current, null);
    } else if (!showBarCode.typeBarcode && barcode2.current) {
      printBarcodes(barcode2.current, null);
    }
  }, [showBarCode]);

  const printBarcodes = (
    barcode1: HTMLElement,
    barcode2: HTMLElement | null
  ) => {
    const pdf = new jsPDF({
      unit: "mm",
      orientation: "landscape",
      format: [100, 150], // Set custom PDF size (width, height)
    });
    if (barcode1 && barcode2) {
      html2canvas(barcode1, { scale: 2 }).then((a1) => {
        const img1 = a1.toDataURL("image/png");
        (selectedObject as any)?.position
          ? pdf.text(
              "Posizione : " + (selectedObject as any)?.position.split(",")[0],
              70,
              7,
              {
                align: "center",
                lineHeightFactor: 1.2,
                renderingMode: "fillThenStroke",
              }
            )
          : null;

        pdf.addImage(img1, "PNG", 30, 8, 90, 45);
        html2canvas(barcode2, { scale: 2 }).then((a2) => {
          const img2 = a2.toDataURL("image/png");
          pdf.addImage(img2, "PNG", 30, 52, 90, 45);
          pdf.save("Objects-barcode.pdf");
          setShowBarCode({
            typeBarcode: false,
            objectBarcode: false,
          });
        });
      });
    } else {
      html2canvas(barcode1, { scale: 2 }).then((a2) => {
        const img2 = a2.toDataURL("image/png");
        pdf.addImage(img2, "PNG", 30, 25, 90, 45);
        pdf.save("Objects-barcode.pdf");
        setShowBarCode({
          typeBarcode: false,
          objectBarcode: false,
        });
      });
    }
  };

  const { data: clients } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/clientCompanies`
        );

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map(
            (item: {
              id: string;
              code: string;
              name: string;
              gucciShowroom: number;
            }) => {
              return {
                code: item.code,
                label: item.name,
                gucciShowroom: item.gucciShowroom,
                value: item.id,
              };
            }
          )
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to get clients",
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const { data: departments } = useQuery({
    queryKey: ["clients", objectInputValues.company],
    queryFn: async () => {
      try {
        if (!objectInputValues?.[objectFieldNames.company].value) {
          return;
        }
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId:
                objectInputValues?.[objectFieldNames.company].value,
            },
          }
        );

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((it) => ({
            label: it.name,
            value: it.id,
          }))
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to get departments for client ${
              objectInputValues?.[objectFieldNames.company].label
            }`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const { data: magazines } = useQuery({
    queryKey: ["magazines", objectInputValues.company],
    queryFn: async () => {
      const params = objectInputValues?.[objectFieldNames.company].value
        ? {
            clientCompanyId:
              objectInputValues?.[objectFieldNames.company].value,
            orderBy: "asc",
          }
        : {};
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/optionWarehouses`,
          {
            params,
          }
        );

        if (
          Array.isArray(res?.data?.warehousesWithClientCompanyId) &&
          Array.isArray(res?.data?.warehousesWithNullClientCompanyId)
        ) {
          const clientWarehouses = res.data.warehousesWithClientCompanyId.map(
            (it) => ({
              label: it.name,
              value: it.id,
            })
          );

          const warehouses = res.data.warehousesWithNullClientCompanyId.map(
            (it) => ({
              label: it.name,
              value: it.id,
            })
          );

          return {
            clientWarehouses,
            warehouses,
          };
        } else {
          throw new Error("Invalid response format");
        }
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
        return error;
      }
    },
  });

  const objectFieldNames = {
    id: "id",
    name: "name",
    quantity: "quantity",
    company: "company",
    department: "department",
    cdc: "cdc",
    society: "society",
    reserved: "reserved",
    contactPerson: "contactPerson",
    origin: "origin",
    entryDate: "entryDate",
    lastMovementDate: "lastMovementDate",
    magazine: "magazine",
    pallet: "pallet",
    state: "state",
    note: "note",
  };

  const warehouseId = objectInputValues?.[objectFieldNames.magazine]?.value;
  const companyId = objectInputValues?.[objectFieldNames.company]?.value;
  const departmentId = objectInputValues?.[objectFieldNames.department]?.value
    ? objectInputValues?.[objectFieldNames.department]?.value
    : null;
  const cdc = objectInputValues?.cdc;

  const { data: pallets } = useQuery({
    queryKey: [
      "pallets",
      objectInputValues.magazine,
      objectInputValues.department,
      objectInputValues.company,
      objectInputValues.cdc,
    ],
    queryFn: async () => {
      try {
        if (!objectInputValues?.[objectFieldNames.magazine].value) {
          return;
        }
        const res = await axios.get(`${process.env.REACT_URI}/api/object/pallets`, {
          params: {
            warehouseId: warehouseId,
            company: companyId,
            department: departmentId,
            cdc: cdc,
          },
        });

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((it) => ({
            label: it.code,
            value: it.id,
            optionalLabel: it.coordinates,
          }))
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Trying to get available pallets for magazine ${
              objectInputValues?.[objectFieldNames.magazine].label
            }`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const shouldDisable = magazines?.clientWarehouses?.filter(
    (item) => item?.value === objectInputValues.magazine?.value
  );

  const handleDimensionChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    key?: number,
    isCreatingNewObject?: boolean
  ) => {
    const oldSplitted = typeInputValues[e.target.name]?.split("x");
    const newValueArray = Array.from(
      { length: 3 },
      (_, index) => oldSplitted?.[index] ?? "0"
    );

    //Add new dimension value to specific location
    newValueArray[key] = e.target.value;
    const setterCallback = (prev) => ({
      ...prev,
      [e.target.name]: newValueArray.join("x"),
    });
    isCreatingNewObject
      ? setObjectInputValues(setterCallback)
      : setTypeInputValues(setterCallback);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    key?: number,
    isCreatingNewObject?: boolean
  ) => {
    if (key != undefined || key != null) {
      const changed = typeInputValues[e.target.name] ?? [];
      changed[key] = e.target.value;
      // Means that we are changing the dimensions input
      if (isCreatingNewObject) {
        setObjectInputValues((prev) => ({ ...prev, [e.target.name]: changed }));
        return;
      }
      setTypeInputValues((prev) => ({ ...prev, [e.target.name]: changed }));
      return;
    }

    if (isCreatingNewObject) {
      setObjectInputValues((prev) => ({
        ...prev,
        [e.target.name]: e.target.value,
      }));
      return;
    }

    setTypeInputValues((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const { mutate } = useMutation({
    mutationKey: ["type"],
    mutationFn: async ({
      action,
      data,
    }: {
      action: ACTION_TYPES;
      data: object;
    }) => {
      try {
        switch (action) {
          case ACTION_TYPES.ADD: {
            const formData = new FormData();

            typeFiles.forEach((file) => {
              formData.append("files", file);
            });

            const res = await axios.post(
              `${process.env.REACT_URI}/api/storageObjectTypes/add`,
              data
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=storageObjectType&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }

            navigate(`/objects/${res?.data?.id}`);

            return res?.data;
          }

          case ACTION_TYPES.EDIT: {
            const formData = new FormData();

            typeFiles
              .filter((el) => !el.isPrefilled)
              .forEach((file) => {
                formData.append("files", file);
              });

            const res = await axios.patch(
              `${process.env.REACT_URI}/api/storageObjectTypes/${id}`,
              data
            );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=storageObjectType&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }

            return res?.data;
          }

          case ACTION_TYPES.DELETE: {
            const res = await axios.delete(
              `${process.env.REACT_URI}/api/storageObjectTypes/${id}`
            );

            navigate(`/objects`);
            return res?.data;
          }
        }
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to make request for type`,
          {
            variant: "error",
          }
        );
      } finally {
        if (action !== ACTION_TYPES.DELETE) {
          setShowTypeInputs(false);
          refetchTypeObjects();
        }
      }
    },
  });

  const storeObjectFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(`${process.env.REACT_URI}/api/storageObjects/${id}`, {
        flag,
      });
      refetchTypeObjects();
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data ||
          error?.message ||
          "Qualcosa è andato storto") + ` | Tentativo di flaggato l'oggetto`,
        {
          variant: "error",
        }
      );
    }
  };

  const addNewType = () => {
    if (!typeInputValues.dimensions) {
      enqueueSnackbar("I valori dimensione sono obbligatori", {
        variant: "error",
      });
      const dimensionsInput = document.querySelector('input[id="dimensions"]');
      if (dimensionsInput) {
        dimensionsInput.focus();
      }
      return;
    }
    const data = {
      name: typeInputValues.label || typeInputValues.name,
      eanCode: typeInputValues.id ?? typeInputValues.eanCode,
      description: typeInputValues.description,
      dimensions: Array.isArray(typeInputValues.dimensions)
        ? typeInputValues.dimensions.join("x")
        : typeInputValues.dimensions,
      quantityType: typeInputValues.quantityType[0].value || "SINGLE",
    };

    mutate({ action: ACTION_TYPES.ADD, data });
  };

  const editType = () => {
    if (!typeInputValues.dimensions) {
      enqueueSnackbar("I valori dimensione sono obbligatori", {
        variant: "error",
      });
      const dimensionsInput = document.querySelector('input[id="dimensions"]');
      if (dimensionsInput) {
        dimensionsInput.focus();
      }
      return;
    }
    const data = {
      name: typeInputValues.label || typeInputValues.name,
      eanCode: typeInputValues.eanCode,
      description: typeInputValues.description,
      dimensions: typeInputValues.dimensions,
      quantityType: typeInputValues.quantityType[0].value || "SINGLE",
      fileIds: typeFiles.filter((el) => el.id).map((it) => it.id),
    };

    mutate({ action: ACTION_TYPES.EDIT, data });
  };

  const magazineValue = objectInputValues[objectFieldNames.magazine]?.value;
  const isMatchingWarehouse = magazines?.clientWarehouses?.some(warehouse => warehouse?.value === magazineValue)
  const isPremiereWarehouse = magazines?.warehouses?.some(warehouse => warehouse?.value === magazineValue)

  const { mutate: objectMutate } = useMutation({
    mutationKey: ["object"],
    mutationFn: async ({
      action,
      data,
      id,
    }: {
      action: ACTION_TYPES;
      data: object;
      id: string;
    }) => {
      try {
        let res;
        const success = () => {
          setObjectInputValues({});
          setShowObjectInputs(false);
          setSelectedObject({});
          refetchTypeObjects();
        };
        switch (action) {
          case ACTION_TYPES.ADD: {
            const formData = new FormData();

            objectFiles.forEach((file) => {
              formData.append("files", file);
            });
            
            if (objectInputValues[objectFieldNames.pallet]?.value) {
              res = await axios.post(
                `${process.env.REACT_URI}/api/storageObjects/add`,
                data
              );
            } else {
              res = await axios.post(
                `${process.env.REACT_URI}/api/client/storage/objects/add`,
                data
              );
            }

            // const res = await axios.post(
            //   `${process.env.REACT_URI}/api/storageObjects/add`,
            //   data
            // );

            if (res.status.toString().startsWith("2")) {
              await axios.post(
                `${process.env.REACT_URI}/api/upload?entity=storageObject&id=${res.data?.id}`,
                formData,
                {
                  params: {
                    headers: { "Content-Type": "multipart/form-data" },
                  },
                }
              );
            }
            success();
            return res?.data;
          }
          case ACTION_TYPES.EDIT: {
            const formData = new FormData();

            objectFiles
              .filter((el) => !el.isPrefilled)
              .forEach((file) => {
                formData.append("files", file);
              });

            if(isPremiereWarehouse){
              const selectedObjectWarehouseType = magazines?.warehouses?.some(warehouse => warehouse?.value === selectedObject?.pallet?.location?.warehouse?.id)
              if(selectedObjectWarehouseType) {
                const res = await axios.patch(
                  `${process.env.REACT_URI}/api/storageObjects/${id}`,
                  data
                );
                if (res.status.toString().startsWith("2")) {
                  await axios.post(
                    `${process.env.REACT_URI}/api/upload?entity=storageObject&id=${res.data?.id}`,
                    formData,
                    {
                      params: {
                        headers: { "Content-Type": "multipart/form-data" },
                      },
                    }
                  );
                }
                
                success();
                return res?.data;
              } else {

                await axios.delete(
                  `${process.env.REACT_URI}/api/client/storage/objects/${selectedObject?.id}`
                );

                const res = await axios.post(
                  `${process.env.REACT_URI}/api/storageObjects/add`,
                  data
                );

                success();
                return res?.data;
              }
            } 

            if(isMatchingWarehouse){
              const selectedObjectWarehouseType = magazines?.clientWarehouses?.some(warehouse => warehouse?.value === selectedObject?.warehouse?.id)
              if(selectedObjectWarehouseType) {
                const res = await axios.patch(
                  `${process.env.REACT_URI}/api/client/storage/objects/${id}`,
                  data
                );
                if (res.status.toString().startsWith("2")) {
                  await axios.post(
                    `${process.env.REACT_URI}/api/upload?entity=storageObject&id=${res.data?.id}`,
                    formData,
                    {
                      params: {
                        headers: { "Content-Type": "multipart/form-data" },
                      },
                    }
                  );
                }
                
                success();
                return res?.data;
              } else {

                await axios.delete(
                  `${process.env.REACT_URI}/api/storageObjects/${selectedObject?.id}`
                );

                const res = await axios.post(
                  `${process.env.REACT_URI}/api/client/storage/objects/add`,
                  data
                );

                success();
                return res?.data;
              }
            }
          }

          case ACTION_TYPES.SEPARA: {

            if(selectedObject[objectFieldNames.pallet]) {
              const res = await axios.post(
                `${process.env.REACT_URI}/api/storageObjects/add`,
                data.newData
              );
  
              if (res.status.toString().startsWith("2")) {
                const res2 = await axios.patch(
                  `${process.env.REACT_URI}/api/storageObjects/${id}`,
                  data.editData
                );
                success();
              }
              return res?.data;
            } else {
              const res = await axios.post(
                `${process.env.REACT_URI}/api/client/storage/objects/add`,
                data.newData
              );
  
              if (res.status.toString().startsWith("2")) {
                const res2 = await axios.patch(
                  `${process.env.REACT_URI}/api/client/storage/objects/${id}`,
                  data.editData
                );
                success();
              }
              return res?.data;
            }
          }
          case ACTION_TYPES.DELETE: {
            let res;
            if (!selectedObject.id) {
              return;
            }

            if (selectedObject?.pallet) {
              res = await axios.delete(
                `${process.env.REACT_URI}/api/storageObjects/${selectedObject?.id}`
              );
              if (res?.data?.message) {
                enqueueSnackbar(res?.data?.message, {
                  variant: "success",
                });
              }
            } else {
              res = await axios.delete(
                `${process.env.REACT_URI}/api/client/storage/objects/${selectedObject?.id}`
              );
            }

            success();

            refetchTypeObjects();

            return res?.data;
          }
        }
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Trying to change objects`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const addNewObject = () => {
    const data = {
      name: objectInputValues[objectFieldNames.name] || "",
      eanCode: objectInputValues[objectFieldNames.id] || "",
      entryDate: objectInputValues[objectFieldNames.entryDate],
      note: objectInputValues[objectFieldNames.note],
      description: "description",
      company: objectInputValues[objectFieldNames.company].value,
      quantity: typeDetails.quantityType.find(
        (item) => item.value === "MULTIPLE"
      )
        ? parseInt(objectInputValues[objectFieldNames.quantity])
        : 1,
      state: objectInputValues[objectFieldNames.state]?.value,
      origin: objectInputValues[objectFieldNames.origin]?.value,
      cdc: objectInputValues[objectFieldNames.cdc] || "",
      society: objectInputValues[objectFieldNames.society] || null,
      reserved:
        objectInputValues[objectFieldNames.reserved]?.value || "Non compilato",
      contactPerson: objectInputValues[objectFieldNames.contactPerson] || "",
      storageObjectTypeId: id,
      palletId: objectInputValues[objectFieldNames.pallet]?.value || null,
      departmentId: objectInputValues[objectFieldNames.department]?.value,
      warehouseId: objectInputValues[objectFieldNames.magazine]?.value,
      lastMovementDate: objectInputValues[objectFieldNames.lastMovementDate] || new Date(),
    };

    objectMutate({ action: ACTION_TYPES.ADD, data });
  };

  const palletId = objectInputValues[objectFieldNames.pallet]?.value;
  const shouldSaveObject = isPremiereWarehouse && pallets?.length === 0 ? false : true;

  const editObject = () => {
    const data = {
      name: objectInputValues[objectFieldNames.name] || "",
      eanCode: objectInputValues[objectFieldNames.id] || "",
      entryDate: objectInputValues[objectFieldNames.entryDate],
      note: objectInputValues[objectFieldNames.note],
      description: "description",
      company: objectInputValues[objectFieldNames.company].value,
      quantity: parseInt(objectInputValues[objectFieldNames.quantity]),
      state: objectInputValues[objectFieldNames.state].value,
      origin: objectInputValues[objectFieldNames.origin].value,
      cdc: objectInputValues[objectFieldNames.cdc] || "",
      society: objectInputValues[objectFieldNames.society],
      reserved: objectInputValues[objectFieldNames.reserved]?.value || "",
      contactPerson: objectInputValues[objectFieldNames.contactPerson],
      storageObjectTypeId: id,
      palletId: isMatchingWarehouse ? null : palletId,
      departmentId: objectInputValues[objectFieldNames.department]?.value,
      fileIds: objectFiles.filter((el) => el.id).map((it) => it.id),
      warehouseId: objectInputValues[objectFieldNames.magazine]?.value,
      lastMovementDate: objectInputValues[objectFieldNames.lastMovementDate],
    };

    objectMutate({ action: ACTION_TYPES.EDIT, data, id: selectedObject.id });
  };

  const separateObject = () => {
    let newQuantity = parseInt(objectInputValues[objectFieldNames.quantity]);
    let oldQuantity = parseInt(selectedObject[objectFieldNames.quantity]);

    if (newQuantity <= 0) {
      return enqueueSnackbar(
        "La quantità da separare deve essere maggiore di 0",
        { variant: "error" }
      );
    }
    if (newQuantity >= oldQuantity) {
      return enqueueSnackbar(
        "La quantità da separare deve essere minore della quantità totale dell'oggetto",
        { variant: "error" }
      );
    }

    const data = {
      quantity: oldQuantity - newQuantity,
      state: selectedObject[objectFieldNames.state],
    };

    const newData = {
      name: objectInputValues[objectFieldNames.id] || "",
      note: selectedObject[objectFieldNames.note],
      description: "description",
      company: selectedObject[objectFieldNames.company],
      quantity: newQuantity,
      state: selectedObject[objectFieldNames.state],
      origin: selectedObject[objectFieldNames.origin],
      storageObjectTypeId: id,
      cdc: objectInputValues[objectFieldNames.cdc]?.value || "",
      society: objectInputValues[objectFieldNames.society],
      reserved: objectInputValues[objectFieldNames.reserved]?.value,
      contactPerson: objectInputValues[objectFieldNames.contactPerson],
      palletId: selectedObject[objectFieldNames.pallet] && selectedObject[objectFieldNames.pallet].id,
      departmentId: selectedObject[objectFieldNames.department].id,
      warehouseId: selectedObject?.warehouse?.id,
    };

    objectMutate({
      action: ACTION_TYPES.SEPARA,
      data: { editData: data, newData },
      id: selectedObject.id,
    });

    // setShowSeparate(false);
  };

  const typeFieldNames = {
    name: "label",
    id: "eanCode",
    dimensions: "dimensions",
    description: "description",
    quantityType: "quantityType",
  };

  const objectSeperateFieldNames = {
    id: "id",
    quantity: "quantity",
  };

  const typeFields = [
    {
      fieldName: typeFieldNames.name,
      label: "Name",
      fieldType: FieldTypes.INPUT,
    },
    {
      fieldName: typeFieldNames.id,
      label: "ID",
      fieldType: FieldTypes.INPUT,
      pattern: "^[A-Za-z0-9]{0,13}$",
    },
    {
      fieldName: typeFieldNames.dimensions,
      label: "DIMENSIONE(cm)",
      fieldType: FieldTypes.DIMENSION,
    },
    {
      fieldName: typeFieldNames.description,
      label: "DESCRIZIONE",
      fieldType: FieldTypes.INPUT,
    },
    {
      fieldName: typeFieldNames.quantityType,
      label: "",
      fieldType: FieldTypes.CHECKBOX,
      options:
        isModifyingType &&
        typeInputValues.quantityType?.[0]?.value == QuantityType.MULTIPLE
          ? [{ label: "Multiplo", value: "MULTIPLE" }]
          : [
              { label: "Multiplo", value: "MULTIPLE" },
              { label: "Singolo", value: "SINGLE" },
            ],
      isInputRadio: true,
    },
  ];

  const separateFields = [
    {
      fieldName: objectSeperateFieldNames.id,
      label: "NEW ID",
      fieldType: FieldTypes.INPUT,
      pattern: "^[A-Za-z0-9]{0,5}$",
      // required: true,
    },
    {
      fieldName: objectSeperateFieldNames.quantity,
      label: "PEZZI DA PRENDERE",
      fieldType: FieldTypes.NUMBER,
      required: true,
    },
  ];

  const objectFields = useMemo(
    () => [
      {
        fieldName: objectFieldNames.name,
        label: "ID",
        fieldType: FieldTypes.INPUT,
        pattern: "^[A-Za-z0-9]{0,5}$",
      },
      {
        fieldName: objectFieldNames.quantity,
        label: "PEZZI",
        fieldType: FieldTypes.INPUT,
      },
      {
        fieldName: objectFieldNames.company,
        label: "DITTA",
        fieldType: FieldTypes.SELECTION,
        options: clients,
      },
      {
        fieldName: objectFieldNames.department,
        label: "DIPARTIMENTO",
        fieldType: FieldTypes.SELECTION,
        options: departments || [],
        dependsOn: objectFieldNames.company,
      },
      {
        fieldName: objectFieldNames.cdc,
        label: "CDC",
        fieldType: FieldTypes.INPUT,
        pattern: "^[A-Za-z0-9]{0,12}$",
      },
      {
        fieldName: objectFieldNames.society,
        label: "SOCIETA'",
        fieldType: FieldTypes.INPUT,
        pattern: "^[A-Za-z0-9 ]{0,30}$",
      },
      {
        fieldName: objectFieldNames.reserved,
        label: "RISERVATO",
        fieldType: FieldTypes.SELECTION,
        options: reservedObjects,
      },
      {
        fieldName: objectFieldNames.contactPerson,
        label: "REFERENTE",
        fieldType: FieldTypes.INPUT,
        pattern: "^[A-Za-z0-9 ]{0,30}$",
      },

      {
        fieldName: objectFieldNames.origin,
        label: "PROVENIENZA",
        fieldType: FieldTypes.SELECTION,
        options:
          Array.isArray(magazines?.clientWarehouses) &&
          Array.isArray(magazines?.warehouses) &&
          magazines.clientWarehouses.length > 0 &&
          magazines.warehouses.length > 0
            ? addExternalSupplier(
                magazines.clientWarehouses.map(
                  (it: { label: string; value: string }) => ({
                    label: it.label,
                    value: it.label,
                  })
                ),
                magazines.warehouses.map(
                  (it: { label: string; value: string }) => ({
                    label: it.label,
                    value: it.label,
                  })
                )
              )
            : [],
      },
      {
        fieldName: objectFieldNames.entryDate,
        label: "DATA PRIMO INGRESSO",
        fieldType: FieldTypes.DATE,
      },
      {
        fieldName: objectFieldNames.lastMovementDate,
        label: "DATA ULTIMO MOVIMENTO",
        fieldType: FieldTypes.DATE,
      },
      {
        fieldName: objectFieldNames.magazine,
        label: "MAGAZZINI",
        fieldType: FieldTypes.SELECTION,
        options:
          Array.isArray(magazines?.clientWarehouses) &&
          Array.isArray(magazines?.warehouses) &&
          magazines.clientWarehouses.length > 0 &&
          magazines.warehouses.length > 0
            ? addAllOptions(
                magazines.clientWarehouses.map(
                  (it: { label: string; value: string }) => ({
                    label: it.label,
                    value: it.value,
                  })
                ),
                magazines.warehouses.map(
                  (it: { label: string; value: string }) => ({
                    label: it.label,
                    value: it.value,
                  })
                )
              )
            : [],
      },
      {
        fieldName: objectFieldNames.pallet,
        label: "BANCALI",
        fieldType: FieldTypes.SELECTION,
        options: pallets ?? [],
        dependsOn: objectFieldNames.magazine,
        dependsOnOtherFields: [
          objectFieldNames.company,
          // objectFieldNames.department,
        ],
        shouldDisable: shouldDisable && shouldDisable?.length > 0,
      },
      {
        fieldName: objectFieldNames.state,
        label: "STATO",
        fieldType: FieldTypes.SELECTION,
        options: [
          { label: "Nuovo", value: "NUOVO" },
          { label: "Buono", value: "BUONO" },
          { label: "Pessimo", value: "PESSIMO" },
        ],
      },
      {
        fieldName: objectFieldNames.note,
        label: "NOTE",
        fieldType: FieldTypes.INPUT,
      },
    ],
    [clients, departments, magazines, pallets]
  );

  const memoizedObjectFields = useMemo(() => {
    return typeDetails?.quantityType?.[0].value === QuantityType.SINGLE
      ? objectActions.filter((it) => it.label != "Separa")
      : objectActions;
  }, [typeDetails?.quantityType, selectedObject]);

  return {
    typeDetails,
    isLoadingTypeDetails,
    typeDetailsError,
    refetchTypeObjects,

    typeActions,
    typeFields,
    objectActions: memoizedObjectFields,
    objectFields,
    handleInputChange,
    handleDimensionChange,
    showBarCode,
    setShowBarCode,
    showTypeInputs,
    showSeparate,
    setShowTypeInputs,
    setShowSeparate,
    showObjectInputs,
    setShowObjectInputs,
    setTypeInputValues,
    typeInputValues,

    addNewType,
    editType,

    addNewObject,
    editObject,

    objectInputValues,
    setObjectInputValues,
    clients,

    selectedObject,
    setSelectedObject,

    isModifyingType,
    setIsModifyingType,

    isModifyingObject,
    setIsModifyingObject,

    handleTypeFilesChange,
    handleObjectTypeFilesChange,
    separateFields,
    separateObject,
    storeObjectFlag,
    barcode1,
    barcode2,

    magazines,

    shouldSaveObject,
  };
};

export default useObjectDetails;
