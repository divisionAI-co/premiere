import { useQuery } from "@tanstack/react-query";
import axios, { AxiosResponse } from "axios";
import { formatDate, removeTuttiOption } from "../../helpers/index";
import { enqueueSnackbar } from "notistack";
import { useState } from "react";

type RadioOption = {
  value: string;
  label: string;
};

export const formatPalletesData = (response: AxiosResponse) => {
  return (
    Array.isArray(response?.data?.data) &&
    response?.data?.data?.map((item: any) => {
      return {
        date: formatDate(item?.createdAt),
        locationNeighbours: item?.locationNeighbour?.name,
        aisle: item?.locationNeighbour?.name.split("-")[0],
        position: item?.locationNeighbour?.name.split("-")[1],
        post: item?.locationNeighbour?.name.split("-")[2],
        dimension: item?.dimension,
        mqEffective: item?.mqEffective,
        mqBillable: item?.mqBillable,
        clientId: item?.clientId,
        cdc: item?.cdc,
        code: item?.code,
        id: item?.id,
        departmentId: item?.departmentId,
        magazine: item?.warehouseDetails?.name,
        warehouseName: item.warehouseDetails?.name,
        warehouseId: item.warehouseDetails?.id,
        note: item?.note,
        isOccupiedBySingleObject: item?.isOccupiedBySingleObject,
        storageObjectType: item?.storageObjectType,
        flag: item?.flag,
        type: item?.locationType,
        images:
          item.file?.map((it: any) => {
            return {
              ...it,
              content: it.path
                ? `${process.env.REACT_URI}/uploads/${it.path}`
                : null,
            };
          }) || [],
        company: item?.company?.name,
        department: item?.department?.name,
      };
    })
  );
};

const useBancali = (selectedRadioInput: RadioOption[]) => {
  const [totalPages, setTotalPages] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);

  const {
    data: pallets,
    refetch: refetchPallets,
    isFetching: isLoadingPallets,
    error: errorPallets,
  } = useQuery({
    queryKey: ["pallets", selectedRadioInput, articlesPerPage, pageNumber],
    queryFn: async () => {
      try {
        // const response = await getPallets({pageNumber, articlesPerPage, selectedRadioInput});
        const magazineId = removeTuttiOption(selectedRadioInput).map(
          (it) => it.value
        );

        const response = await axios.get(
          `${process.env.REACT_URI}/api/pallets/unflagged`,
          {
            params: {
              page: pageNumber,
              pageSize: articlesPerPage,
              warehouseId: magazineId,
            },
          }
        );
        setTotalPages(response?.data?.totalPages);
        return formatPalletesData(response);
      } catch (error: any) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di ottenere bancali`,
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const {
    data: flaggedPallets,
    refetch: refetchFlaggedPallets,
    isFetching: isLoadingFlaggedPallets,
    error: errorFlaggedPallets,
  } = useQuery({
    queryKey: ["flaggedPallets", selectedRadioInput],
    queryFn: async () => {
      try {
        const magazineId = removeTuttiOption(selectedRadioInput).map(
          (it) => it.value
        );

        const response = await axios.get(
          `${process.env.REACT_URI}/api/pallets/flagged`,
          {
            params: {
              warehouseId: magazineId,
            },
          }
        );
        return formatPalletesData(response);
      } catch (error: any) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di ottenere bancali`,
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
    pallets,
    flaggedPallets,

    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingPallets,
    isLoadingFlaggedPallets,

    // Error
    errorPallets,
    errorFlaggedPallets,
    // Refetch
    refetchPallets,
    refetchFlaggedPallets,
  };
};

export default useBancali;
