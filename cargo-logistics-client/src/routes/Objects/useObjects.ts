import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useEffect, useState } from "react";

const useObjects = (enqueueSnackbar: EnqueueSnackbar) => {

  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1)
  const [articlesPerPage, setArticlesPerPage] = useState(10)

  const { data: typesWithObjects, refetch: refetchObjects, isFetching: isLoadingObjects } = useQuery({
    queryKey: ["objects"],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/storageObjectTypes`,
          {
            params: {
              page: pageNumber,
              pageSize: articlesPerPage,
            },
          }
        );

        setTotalPages(res?.data?.totalPages)
        const mappedResponse = res?.data?.data.map(el => {
          return {
            label: el?.name,
            id: el?.id,
            eanCode: el?.eanCode,
            dimensions: el?.dimensions,
            description: el?.description,
            quantityType: el?.quantityType,
            storageObjects: el?.storageObject?.sort((a: { name: string; }, b: { name: string; }) => a?.name > b?.name ? -1 : 1 )
          }
        })

        return mappedResponse
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to get objects`,
          {
            variant: "error",
          }
        );
        return error
      }
    },
  });

  const storeObjectFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(
        `${process.env.REACT_URI}/api/storageObjects/${id}`, {flag}
      );
      refetchObjects()
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data || error?.message || "Something went wrong") +
        ` | Trying to flag object`,
        {
          variant: "error",
        }
      );
    }
  };


  useEffect(() => {
    refetchObjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pageNumber,
    articlesPerPage
  ])

  const objectColumns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Pz.",
      key: "quantity",
    },
    {
      label: "Codice",
      key: "eanCode",
    },
    {
      label: "Dipartimento",
      key: "department",
      key2: "name"
    },
    {
      label: "Ricevuto Da",
      key: "position",
    },
    {
      label: "Posizione",
      key: "position",
    },
    {
      label: "Bancale",
      key: "position",
    },
    {
      label: "Stato",
      key: "state",
    },
  ]
  const columns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Im",
      key: "image",
    },
    {
      label: "N",
      key: "note",
    },
    {
      label: "Pz.",
      key: "quantity",
    },
    {
      label: "Codice",
      key: "eanCode",
    },
    {
      label: "Data",
      key: "entryDate",
    },
    {
      label: "Cliente",
      key: "department",
      key2: "clientCompany",
      key3: "name"
    },
    {
      label: "Dipartimento",
      key: "department",
      key2: "name"
    },
    {
      label: "Ricevuto Da",
      key: "position",
    },
    {
      label: "Posizione",
      key: "position",
    },
    {
      label: "Bancale",
      key: "position",
    },
    {
      label: "Stato",
      key: "state",
    },
  ];
  return {
    // Objects data
    typesWithObjects,

    columns,
    objectColumns,
    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingObjects,
    storeObjectFlag
  };
};

export default useObjects;
