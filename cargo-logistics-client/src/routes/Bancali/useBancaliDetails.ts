import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { image } from "html2canvas/dist/types/css/types/image";
import { EnqueueSnackbar } from "notistack";
import { useState } from "react";

const useBancaliDetails = (id, enqueueSnackbar: EnqueueSnackbar, storageObjectCode: string | undefined) => {
  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);

  const {
    data: typesWithObjects,
    refetch: refetchObjects,
    isFetching: isLoadingObjects,
    error: errorFetchingObjects,
  } = useQuery({
    queryKey: ["objects", articlesPerPage, pageNumber],
    queryFn: async () => {
      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/pallets/${id}`,
          {
            params: {
              page: pageNumber,
              pageSize: articlesPerPage,
              storageObjectCode: storageObjectCode,
            },
          }
        );

        setTotalPages(res?.data?.totalPages);

        return (
          res?.data?.data?.map((el) => {
            return {
              label: el?.name,
              id: el?.id,
              eanCode: el?.eanCode,
              dimensions: el?.dimensions,
              description: el?.description,
              quantityType: el?.quantityType,
              storageObjects: el?.storageObject,
              // image: `data:image/png;base64,${el?.file?.[0]?.content}`,
              image: el?.file?.[0]?.path ? `${process.env.REACT_URI}/uploads/${el?.file?.[0]?.path}` : null
            };
          }) || []
        );
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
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

    // Error
    errorFetchingObjects,

    // Refetch
    refetchObjects,
  };
};

export default useBancaliDetails;
