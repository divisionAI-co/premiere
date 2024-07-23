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
        setIsModifying(false);
        setShowInputs(true);
      },
      isDependentOnRowSelect: false,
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
        setIsModifying(true);
        setShowInputs(true);
      },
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
      isDependentOnRowSelect: true,
    },
  ];

  const columns = [
    { label: "Im", key: "images" },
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

  const [files, setFiles] = useState([]);

  const [isModifying, setIsModifying] = useState(false);

  const handleFileChanges = (files) => {
    setFiles(files);
  };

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

        return (
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map(
            (item: { id: string; coordinates: string; note?: string }) => {
              // Change image link below and add note field, from BE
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
    mutate({
      type: ACTION_TYPES.ADD,
      data: {
        coordinates: coordinates,
        warehouseId: magazziniId,
        note: formFields.note,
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
    mutate({
      type: ACTION_TYPES.EDIT,
      data: {
        coordinates: coordinates,
        warehouseId: magazziniId,
        note: formFields.note,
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
  };
};

export default useMagazineDetails;
