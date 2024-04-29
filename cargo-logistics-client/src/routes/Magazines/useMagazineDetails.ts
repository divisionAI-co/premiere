import { useContext, useState } from "react";
import { Context } from "../../context";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ACTION_TYPES } from "./useMagazines";
import { EnqueueSnackbar } from "notistack";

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
        setShowInputs(true);
      },
    },
    {
      label: "Modifica Selezionata",
      onClick: () => {
        selectedRow?.toString() &&
          setFormFields({
            [editFields.corsia]: positions[selectedRow].code.split("-")[0],
            [editFields.campata]: positions[selectedRow].code.split("-")[1],
            [editFields.posto]: positions[selectedRow].code.split("-")[2],
            [editFields.note]: positions[selectedRow].note,
          });
        setShowInputs(true);
      },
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
            onCancel: () => {
              alert("cancel callback called");
            },
          });
      },
    },
  ];

  const columns = [
    { label: "Im", key: "image" },
    {
      label: "Codice",
      key: "code",
    },
    {
      label: "Note",
      key: "note",
    },
  ];

  const editFields = {
    corsia: "corsia",
    campata: "campata",
    posto: "posto",
    note: "note",
  };

  const navigate = useNavigate();

  const { setShowConfirmationModal } = useContext(Context);

  const [selectedRow, setSelectedRow] = useState<number | undefined>();

  const [showInputs, setShowInputs] = useState(false);
  const [formFields, setFormFields] = useState<{
    corsia?: string;
    campata?: string;
    posto?: string;
    note?: string;
  }>({});

  const handleEditInputChange = (e: {
    target: { name: string; value: string };
  }) => {
    setFormFields((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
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

        return res?.data?.data.map((item: { id: string; coordinates: string }) => {
          // Change image link below and add note field, from BE
          return {
            id: item.id,
            code: item.coordinates,
            image:
              "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
          };
        });
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            // @ts-expect-error-error
            error?.message ||
            "Something went wrong") + ` | Trying to get current positions`,
          {
            variant: "error",
          }
        );
        return error;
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
            await axios.post(
              `${process.env.REACT_URI}/api/locations/add`,
              data
            );

            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Something went wrong") + ` | Trying to add position`,
              {
                variant: "error",
              }
            );
            return error;
          } finally {
            refetchPositions();
            setShowInputs(false);
          }
        }
        case ACTION_TYPES.EDIT: {
          try {
            await axios.patch(
              `${process.env.REACT_URI}/api/locations/${id}`,
              data
            );

            return true;
          } catch (error) {
            enqueueSnackbar(
              // @ts-expect-error-error
              (error?.response?.data ||
                // @ts-expect-error-error
                error?.message ||
                "Something went wrong") + ` | Trying to edit position ${id}`,
              {
                variant: "error",
              }
            );
            return error;
          } finally {
            refetchPositions();
            setShowInputs(false);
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
                "Something went wrong") + ` | Trying to delete position ${id}`,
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

  const addNewPosition = () => {
    mutate({
      type: ACTION_TYPES.ADD,
      data: {
        coordinates: `${formFields.corsia}-${formFields.campata}-${formFields.posto}`,
        warehouseId: magazziniId,
        note: formFields.note
      },
    });
  };

  const editPosition = (id: string) => {
    if (!id) {
      return;
    }
    mutate({
      type: ACTION_TYPES.EDIT,
      data: {
        coordinates: `${formFields.corsia}-${formFields.campata}-${formFields.posto}`,
        warehouseId: magazziniId,
        note: formFields.note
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

  return {
    // QuickActions
    actions,
    // Data
    positions,
    columns,

    selectedRow,
    setSelectedRow,

    showInputs,
    setShowInputs,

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
  };
};

export default useMagazineDetails;

//   const magazines = [
//     {
//       id: "1",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX0",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "2",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX1",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "3",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX2",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "4",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX3",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "5",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX4",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "6",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX5",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "7",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX6",
//       note: "Sopra alla scansia verde",
//     },
//     {
//       id: "8",
//       image:
//         "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
//       code: "XX-XXX-XX7",
//       note: "Sopra alla scansia verde",
//     },
//   ];
