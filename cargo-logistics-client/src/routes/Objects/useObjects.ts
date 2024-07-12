import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useEffect, useState } from "react";

const useObjects = (enqueueSnackbar: EnqueueSnackbar) => {
  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);
  const createPallet = (pallet: any | null) => {
    console.log('PALLET', pallet === null, pallet)
    if(pallet !== null) return pallet

    return {
      "location": {
          "coordinates": "",
          "warehouse": {
              "id": "",
              "name": "",
              "streetName": null,
              "postCode": null,
              "locality": null,
              "province": null,
              "country": "",
              "clientCompanyId": "",
              "order": null
          }
      },
      "code": "",
      "id": ""
  }
  }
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
            return {
              images:
                el.file?.map((it) => {
                  return {
                    ...it,
                    content: it.path ? `${process.env.REACT_URI}/uploads/${it.path}` : null,
                  };
                }) || [],
              label: el?.name,
              id: el?.id,
              eanCode: el?.eanCode,
              dimensions: el?.dimensions,
              description: el?.description,
              quantityType: el?.quantityType,
              storageObjects: el.storageObject
                ?.map((el) => ({
                  ...el,
                  pallet: createPallet(el.pallet), 
                  images:
                    el.file?.map((it) => {
                      return {
                        ...it,
                        content: it?.path
                          ? `${process.env.REACT_URI}/uploads/${it.path}`
                          : undefined,
                      };
                    }) || [],
                }))
                .sort((a: { name: string }, b: { name: string }) =>
                  a?.name > b?.name ? -1 : 1
                ),
            };
          });

        return mappedResponse;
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
