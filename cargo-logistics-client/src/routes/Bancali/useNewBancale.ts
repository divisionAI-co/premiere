import { useMutation, useQuery } from "@tanstack/react-query";
import { ACTION_TYPES } from "../Magazines/useMagazines";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { MagazineType } from "../Magazines";
import { EnqueueSnackbar } from "notistack";
export enum Types {
  TEXT = "text",
  SELECTION = "selection",
  DATE = "date",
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
  dimension: "",
  note: "",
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
    note: "note",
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
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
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

  const [coordinates, setCoordinates] = useState({});

  useEffect(() => {
    const arrayOfCoordinates = [];

    Array.isArray(locations) &&
      locations?.forEach((el: { coordinates: string }) => {
        arrayOfCoordinates.push(el.coordinates);
      });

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
        label: "MQ",
        name: fieldNames.mq,
        value: formValues[fieldNames.mq],
        type: Types.TEXT,
        required: true,
      },
      {
        label: "NOTE",
        name: fieldNames.note,
        value: formValues[fieldNames.note],
        type: Types.TEXT,
      },
    ],
    [
      magazines,
      coordinates,
      formValues.aisle.value,
      formValues.position.value,
      formValues[fieldNames.dimension],
    ]
  );

  const dimensionIndex = fields.findIndex(
    (it) => it.name == fieldNames.dimension
  );

  useEffect(() => {
    setFormValues((prev) => ({
      ...prev,
      [fieldNames.mq]:
        formValues[fieldNames.dimension].value == "STANDARD"
          ? "2"
          : formValues[fieldNames.dimension].value == "FUORI_MISURA"
          ? "4"
          : "",
    }));
    // Everytime the dimension changes
  }, [fields[dimensionIndex]]);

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
                "Qualcosa è andato storto") + " | Tentativo di aggiungere bancalo",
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

  const addPallet = () => {
    const locationId = locations?.filter(
      (el) =>
        el.coordinates ==
        `${formValues.aisle.label}-${formValues.position.label}-${formValues.post.label}`
    );

    const data = {
      locationId: locationId[0]?.id,
      dimension: formValues.mq,
      note: formValues.note,
      code: formValues.code,
      createdAt: formValues.date,
      isOccupiedBySingleObject:
        formValues.dimension?.value === "dimension 2" ? true : false,
      fileIds: files.filter((el) => el.id).map((it) => it.id),
    };
    mutate({
      type: ACTION_TYPES.ADD,
      data,
    });
  };

  return {
    fields,
    formValues,
    fieldNames,
    addPallet,
    setFormValues,
    handleInputChange,
    handleFilesChanges,
  };
};

export default useNewBancale;
