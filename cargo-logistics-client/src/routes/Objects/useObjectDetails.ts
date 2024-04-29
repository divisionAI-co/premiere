import { useState } from "react";
import { FieldTypes } from "../../components/core/RenderInput";
import useObjects from "./useObjects";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { ACTION_TYPES } from "../../enum";
import { EnqueueSnackbar } from "notistack";

const useObjectDetails = (id: string, enqueueSnackbar: EnqueueSnackbar, navigate: (val: string) => void) => {
  // const typeDetails = {
  //   label: "Poltrona Gialla con gambe rosse",
  //   id: "0000000000000",
  //   eanCode: "00234230000837000002300",
  //   images: [
  //     "https://www.bludot.com/media/catalog/product/f/d/fd1_lngchr_bh_frontlow-field-lounge-chair-tait-blush_2.jpg?optimize=medium&fit=bounds&height=1200&width=1500&canvas=1500:1200",
  //     "https://www.hermanmiller.com/content/dam/hmicom/page_assets/products/aeron_chair/202106/it_prd_ovw_aeron_chair_03.gif.rendition.1600.1600.png",
  //   ],
  //   dimensions: "23x21x18",
  //   description: "Poltrona gialla con gambe rosse in scatola legno.",
  //   quantityType: "Singolo",
  //   storageObjects: [
  //     {
  //       id: "1",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "2",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "3",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "4",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "5",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "6",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //     {
  //       id: "7",
  //       isFlagged: false,
  //       images: [
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //       ],
  //       code: "XXXXXXXXX",
  //       date: "20/20/2020",
  //       magazine: "Via Verdi",
  //       position: "XX-XXX-XXX",
  //       aisle: "x",
  //       mq: "x",
  //       post: "x",
  //       dimension: "Furi Misura",
  //     },
  //   ],
  // };


  const [selectedObject, setSelectedObject] = useState({})
  const [isModifyingType, setIsModifyingType] = useState(false)
  const [isModifyingObject, setIsModifyingObject] = useState(false)


  const { data: typeDetails, isFetching: isLoadingTypeDetails, error: typeDetailsError, refetch: refetchTypeObjects } = useQuery({
    queryKey: ['typeDetails', id],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/storageObjectTypes/${id}`
        )

        const mappedResponse = {
          label: res?.data?.name,
          id: res?.data?.id,
          eanCode: res?.data?.eanCode,
          images: [
            // "https://www.bludot.com/media/catalog/product/f/d/fd1_lngchr_bh_frontlow-field-lounge-chair-tait-blush_2.jpg?optimize=medium&fit=bounds&height=1200&width=1500&canvas=1500:1200",
            // "https://www.hermanmiller.com/content/dam/hmicom/page_assets/products/aeron_chair/202106/it_prd_ovw_aeron_chair_03.gif.rendition.1600.1600.png",
          ],
          dimensions: res?.data?.dimensions,
          description: res?.data?.description,
          quantityType: [{ label: res?.data?.quantityType == 'MULTIPLE' ? 'Multiplo' : 'Singolo', value: res?.data?.quantityType }],
          storageObjects: res?.data?.storageObject
        }


        return mappedResponse

      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          " | Trying to edit pallet position",
          {
            variant: "error",
          }
        );
        return error
      }
    }
  })

  const typeActions = [
    {
      label: "Modifica",
      id: "modify",
      onClick: () => {
        setTypeInputValues(typeDetails)
        setShowTypeInputs(true);
        setIsModifyingType(true)
      },
    },
    {
      label: "Nuovo",
      id: "nuovo",
      onClick: () => {
        setTypeInputValues({})
        setShowTypeInputs(true);
        setIsModifyingType(false)
      },
    },
    {
      label: "Cancella",
      id: "cancella",
      onClick: () => { },
    },
  ];
  const objectActions = [
    {
      label: "Modifica",
      onClick: () => {
        setObjectInputValues({
          ...selectedObject,
          entryDate: new Date(selectedObject?.entryDate).getDate(),
          magazine: {
            label: selectedObject?.pallet?.location?.warehouse?.name,
            value: selectedObject?.pallet?.location?.warehouse?.id
          },
          "note": selectedObject?.note,
          company: {
            label: selectedObject?.department?.clientCompany?.name,
            value: selectedObject?.department?.clientCompany?.id
          },
          state: {
            label: selectedObject?.state,
            value: selectedObject?.state
          },
          department: {
            label: selectedObject.department.name,
            value: selectedObject.department.id
          },
          pallet: {
            label: selectedObject.pallet.code,
            value: selectedObject.pallet.id
          }
        })
        setShowObjectInputs(true);
        setIsModifyingObject(true)
      },
    },
    {
      label: "Nuovo",
      onClick: () => {
        setObjectInputValues({})
        setShowObjectInputs(true);
        setIsModifyingObject(false)
      },
    },
    {
      label: "Cancella",
      onClick: () => { },
    },
    {
      label: "Separa",
      onClick: () => { },
    },
  ];

  const { columns } = useObjects(enqueueSnackbar);

  const [showBarCode, setShowBarCode] = useState({
    typeBarcode: false,
    objectBarcode: false
  });

  const [showTypeInputs, setShowTypeInputs] = useState(false);
  const [typeInputValues, setTypeInputValues] = useState({
    dimensions: [],
    description: "",
    quantityType: "",
  });

  const [showObjectInputs, setShowObjectInputs] = useState(false);
  const [objectInputValues, setObjectInputValues] = useState({
    id: '',
    images: [],
    description: ''
  });

  const { data: clients } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/clientCompanies`
        );

        return res?.data?.data.map(
          (item: { id: string; code: string; name: string }) => {
            return { code: item.code, label: item.name, value: item.id };
          }
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          " | Trying to get clients",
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

        return res?.data?.data?.map((it) => ({
          label: it.name,
          value: it.id,
        }));
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to get departments for client ${objectInputValues?.[objectFieldNames.company].label}`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const { data: magazines } = useQuery({
    queryKey: ["magazines"],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`);

        return res?.data?.data?.map((it) => ({
          label: it.name,
          value: it.id,
        }));
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to get magazines`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const { data: pallets } = useQuery({
    queryKey: ["clients", objectInputValues.magazine],
    queryFn: async () => {
      try {
        if (!objectInputValues?.[objectFieldNames.magazine].value) {
          return;
        }
        const res = await axios.get(`${process.env.REACT_URI}/api/pallets`, {
          params: {
            warehouseId: objectInputValues?.[objectFieldNames.magazine].value,
          },
        });

        return res?.data?.data?.map((it) => ({
          label: it.code,
          value: it.id,
        }));
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to get available pallets for magazine ${objectInputValues?.[objectFieldNames.magazine].label}`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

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
    mutationFn: async ({ action, data }: { action: ACTION_TYPES, data: object }) => {
      try {

        switch (action) {

          case ACTION_TYPES.ADD: {
            const res = await axios.post(
              `${process.env.REACT_URI}/api/storageObjectTypes/add`,
              data
            );

            navigate(`/objects/${res?.data?.id}`)

            return res?.data;
          }

          case ACTION_TYPES.EDIT: {
            const res = await axios.patch(
              `${process.env.REACT_URI}/api/storageObjectTypes/${id}`,
              data
            );

            return res?.data;
          }
        }
      }
      catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to make request for type`,
          {
            variant: "error",
          }
        );
        return error;
      } finally {
        setShowTypeInputs(false)
        refetchTypeObjects()
      }
    },
  });

  const addNewType = () => {
    const data = {
      name: typeInputValues.label || typeInputValues.name,
      eanCode: typeInputValues.id ?? typeInputValues.eanCode,
      description: typeInputValues.description,
      dimensions: typeInputValues.dimensions.join("x"),
      quantityType: typeInputValues.quantityType[0].value || "SINGLE",
    };

    mutate({ action: ACTION_TYPES.ADD, data });
  };

  const editType = () => {
    const data = {
      name: typeInputValues.label || typeInputValues.name,
      eanCode: typeInputValues.eanCode,
      description: typeInputValues.description,
      dimensions: typeInputValues.dimensions,
      quantityType: typeInputValues.quantityType[0].value || "SINGLE",
    };

    mutate({ action: ACTION_TYPES.EDIT, data });
  };

  const { mutate: objectMutate } = useMutation({
    mutationKey: ["object"],
    mutationFn: async ({ action, data, id }: { action: ACTION_TYPES, data: object, id: string }) => {
      try {
        switch (action) {
          case ACTION_TYPES.ADD: {
            const res = await axios.post(
              `${process.env.REACT_URI}/api/storageObjects/add`,
              data
            );

            setObjectInputValues({});
            setShowObjectInputs(false);

            refetchTypeObjects()

            return res?.data;
          }
          case ACTION_TYPES.EDIT: {

            const res = await axios.patch(
              `${process.env.REACT_URI}/api/storageObjects/${id}`,
              data
            );


            setObjectInputValues({});
            setShowObjectInputs(false);

            refetchTypeObjects()

            return res?.data;
          }
        }

      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to change objects`,
          {
            variant: "error",
          }
        );
        return error;
      } finally {
        setShowTypeInputs(false);
      }
    },
  });

  const addNewObject = () => {
    const data = {
      name: objectInputValues[objectFieldNames.id] || "",
      note: objectInputValues[objectFieldNames.note],
      description: "description",
      company: objectInputValues[objectFieldNames.company].value,
      quantity: parseInt(objectInputValues[objectFieldNames.quantity]),
      state: objectInputValues[objectFieldNames.state].value,
      origin: objectInputValues[objectFieldNames.origin],
      storageObjectTypeId: id,
      palletId: objectInputValues[objectFieldNames.pallet].value,
      departmentId: objectInputValues[objectFieldNames.department]?.value,
    };

    objectMutate({ action: ACTION_TYPES.ADD, data });
  };

  const editObject = () => {
    const data = {
      name: objectInputValues[objectFieldNames.id] || "",
      note: objectInputValues[objectFieldNames.note],
      description: "description",
      company: objectInputValues[objectFieldNames.company].value,
      quantity: parseInt(objectInputValues[objectFieldNames.quantity]),
      state: objectInputValues[objectFieldNames.state].value,
      origin: objectInputValues[objectFieldNames.origin],
      storageObjectTypeId: id,
      palletId: objectInputValues[objectFieldNames.pallet].value,
      departmentId: objectInputValues[objectFieldNames.department]?.value,
    };

    objectMutate({ action: ACTION_TYPES.EDIT, data, id: selectedObject.id });
  };


  const typeFieldNames = {
    name: "label",
    id: "eanCode",
    dimensions: "dimensions",
    description: "description",
    quantityType: "quantityType",
  };

  const objectFieldNames = {
    id: "id",
    quantity: "quantity",
    company: "company",
    department: "department",
    origin: "origin",
    entryDate: "entryDate",
    magazine: "magazine",
    pallet: "pallet",
    state: "state",
    note: "note",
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
      pattern: '^[A-Z0-9]{0,13}$'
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
      options: [
        { label: "Multiplo", value: "MULTIPLE" },
        { label: "Singolo", value: "SINGLE" },
      ],
      isInputRadio: true,
    },
  ];

  const objectFields = [
    {
      fieldName: objectFieldNames.id,
      label: "ID",
      fieldType: FieldTypes.INPUT,
      pattern: '^[A-Z0-9]{0,5}$'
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
    },
    {
      fieldName: objectFieldNames.origin,
      label: "PROVENIEZA",
      fieldType: FieldTypes.INPUT,
    },
    {
      fieldName: objectFieldNames.entryDate,
      label: "DATA",
      fieldType: FieldTypes.INPUT,
    },
    {
      fieldName: objectFieldNames.magazine,
      label: "MAGAZZINI",
      fieldType: FieldTypes.SELECTION,
      options: magazines ?? [],
    },
    {
      fieldName: objectFieldNames.pallet,
      label: "BANCALI",
      fieldType: FieldTypes.SELECTION,
      options: pallets ?? [],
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
  ];

  return {
    typeDetails,
    isLoadingTypeDetails,
    typeDetailsError,
    refetchTypeObjects,

    typeActions,
    typeFields,
    objectActions,
    objectFields,
    handleInputChange,
    showBarCode,
    setShowBarCode,
    showTypeInputs,
    setShowTypeInputs,
    showObjectInputs,
    setShowObjectInputs,
    columns,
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
    setIsModifyingObject
  };
};

export default useObjectDetails;
