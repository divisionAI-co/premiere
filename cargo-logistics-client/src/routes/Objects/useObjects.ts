import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useEffect, useState } from "react";
import {createPallet} from "../../helpers/index"

const useObjects = (enqueueSnackbar: EnqueueSnackbar) => {
  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);


  const {
    data: typesWithObjects,
    refetch: refetchObjects,
    isFetching: isLoadingObjects,
  } = useQuery({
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

        setTotalPages(res?.data?.totalPages);
        const mappedResponse =
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((el) => {
            const unifiedStorageObjects = [
              ...(el.storageObject?.map((obj) => ({
                ...obj,
                pallet: createPallet(obj.pallet),
                images:
                  obj.file?.map((file) => ({
                    ...file,
                    content: file?.path
                      ? `${process.env.REACT_URI}/uploads/${file?.path}`
                      : null,
                  })) || [],
                entryDate: obj?.entryDate
                  ? moment(obj?.entryDate).format("DD/MM/YYYY")
                  : obj?.entryDate,
                updatedAt: obj?.updatedAt
                  ? moment(obj?.updatedAt).format("DD/MM/YYYY")
                  : obj?.updatedAt,
              })) || []),
              ...(el.clientStorageObject?.map((clientObj) => ({
                ...clientObj,
                entryDate: clientObj?.entryDate
                  ? moment(clientObj?.entryDate).format("DD/MM/YYYY")
                  : clientObj?.entryDate,
                updatedAt: clientObj?.updatedAt
                  ? moment(clientObj?.updatedAt).format("DD/MM/YYYY")
                  : clientObj?.updatedAt,
                lastMovementDate: clientObj?.lastMovementDate
                  ? moment(clientObj?.lastMovementDate).format("DD/MM/YYYY")
                  : clientObj?.lastMovementDate,
              })) || []),
            ];
  
            // Sort the unified array by name
            const sortedUnifiedStorageObjects = unifiedStorageObjects.sort(
              (a, b) => (a?.name > b?.name ? -1 : 1)
            );
  
            return {
              images:
                el.file?.map((file) => ({
                  ...file,
                  content: file?.path
                    ? `${process.env.REACT_URI}/uploads/${file?.path}`
                    : null,
                })) || [],
              label: el?.name,
              id: el?.id,
              eanCode: el?.eanCode,
              dimensions: el?.dimensions,
              description: el?.description,
              quantityType: el?.quantityType,
              storageObjects: sortedUnifiedStorageObjects,
            };
          });
        return mappedResponse;
      } catch (error) {
        enqueueSnackbar(
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            ` | Tentare di ottenere oggetti`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const storeObjectFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(`${process.env.REACT_URI}/api/storageObjects/${id}`, {
        flag,
      });
      refetchObjects();
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data || error?.message || "Qualcosa è andato storto") +
          ` | Tentativo di flaggato l'oggetto`,
        {
          variant: "error",
        }
      );
    }
  };

  useEffect(() => {
    refetchObjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, articlesPerPage]);

  return {
    // Objects data
    typesWithObjects,

    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingObjects,
    storeObjectFlag,
  };
};

export default useObjects;
