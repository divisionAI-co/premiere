import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useState } from "react";

const useBancaliDetails = (id, enqueueSnackbar: EnqueueSnackbar) => {

    const [totalPages, setTotalPages] = useState(1);

    const [pageNumber, setPageNumber] = useState(1)
    const [articlesPerPage, setArticlesPerPage] = useState(10)


    const { data: typesWithObjects, refetch: refetchObjects, isFetching: isLoadingObjects, error: errorFetchingObjects } = useQuery({
        queryKey: ["objects", articlesPerPage, pageNumber],
        queryFn: async () => {
            try {
                const res = await axios.get(
                    `${process.env.REACT_URI}/api/pallets/${id}`,
                    {
                        params: {
                            page: pageNumber,
                            pageSize: articlesPerPage,
                        },
                    }
                );

                setTotalPages(res?.data?.totalPages)

                const mappedResponse = Array.isArray(res?.data?.data) && res?.data?.data?.map(el => {
                    return {
                        label: el?.name,
                        id: el?.id,
                        eanCode: el?.eanCode,
                        dimensions: el?.dimensions,
                        description: el?.description,
                        quantityType: el?.quantityType,
                        storageObjects: el?.storageObject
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
        refetchObjects
    };


}

export default useBancaliDetails