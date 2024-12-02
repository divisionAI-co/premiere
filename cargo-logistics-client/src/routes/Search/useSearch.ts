import { useQueries, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { EnqueueSnackbar } from "notistack";
import { useContext, useEffect, useState } from "react";
import { Context } from "../../context";
import { SearchResults as SearchResultsEnum } from "../../enum";
import { addTuttiOption, removeTuttiOption } from "../../helpers";

const useSearch = (enqueueSnackbar: EnqueueSnackbar) => {
  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);

  const { searchCriteria, setSearchCriteria } = useContext(Context);
  const { user } = useContext(Context);

  const {
    data: searchResults,
    refetch: search,
    isFetching: isSearching,
    error: searchError,
  } = useQuery({
    queryKey: ["search", pageNumber, articlesPerPage],
    queryFn: async () => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/search`, {
          params: {
            // Page size
            page: pageNumber || undefined,
            pageSize: articlesPerPage || undefined,

            // Search criterias
            clientCompanyId: removeTuttiOption(searchCriteria?.clients).map(
              (it) => it.value
            ),
            departmentId: removeTuttiOption(searchCriteria?.departments).map(
              (it) => it.value
            ),
            warehouseId: [
              ...removeTuttiOption(searchCriteria?.premiere_magazines).map(
                (it) => it.value
              ),
              ...removeTuttiOption(searchCriteria?.clients_magazines).map(
                (it) => it.value
              ),
            ],
            flag: removeTuttiOption(searchCriteria?.flag).map((it) => it.value),
            name: searchCriteria.input,
          },
        });

        setTotalPages(res?.data?.totalPages);

        setSearchCriteria((prev) => ({ ...prev, reset: false }));

        return res?.data?.data as SearchResultsEnum;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Tentativo di ricerca",
          {
            variant: "error",
          }
        );
        return error;
      } finally {
        setSearchCriteria((prev) => ({ ...prev, reset: false }));
      }
    },
    enabled: false,
  });

  const storeObjectFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(`${process.env.REACT_URI}/api/storageObjects/${id}`, {
        flag,
      });
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data ||
          error?.message ||
          "Qualcosa è andato storto") + ` | Tentativo di flaggato l'oggetto`,
        {
          variant: "error",
        }
      );
    }
  };

  useEffect(() => {
    if (
      searchCriteria.input ||
      searchCriteria.clients?.length > 0 ||
      searchCriteria.departments?.length > 0 ||
      searchCriteria.flag?.length > 0 ||
      searchCriteria.clients_magazines?.length > 0 ||
      searchCriteria.premiere_magazines?.length > 0 ||
      !searchCriteria.reset
    ) {
      search();
    }
  }, [pageNumber, articlesPerPage]);

  const queryEndpoints = [
    {
      endpoint: "/clientCompanies",
      params: {},
    },
    {
      endpoint: "/warehouses",
      params: {},
    },
  ];

  const results = useQueries({
    queries: queryEndpoints?.map((el, ind) => ({
      queryKey: ["criteria", ind],
      queryFn: async () => {
        const res = await axios.get(
          `${process.env.REACT_URI}/api${el.endpoint}`,
          {
            params: el.params,
          }
        );

        return res.data;
      },
    })),
  });

  const optionsData = results[0].data?.data || [];

  const filteredOptions =
    user.role === "CLIENTI"
      ? optionsData.filter((el) => el.id === results[0].data?.data?.[0].id)
      : optionsData;

  const options = addTuttiOption(filteredOptions)?.map((el) => ({
    label: el.label ?? el.name,
    value: el.value ?? el.id,
    shouldSelectAll: el?.shouldSelectAll,
  }));

  const [clientDepartments, setClientDepartments] = useState();
  const [clientWarehousesSearch, setClientWarehousesSearch] = useState();

  useEffect(() => {
    const fetchData = async (url, clientCompanyId) => {
      try {
        const res = await axios.get(`${process.env.REACT_URI}/api/${url}`, {
          params: {
            clientCompanyId,
          },
        });

        return res.data?.data?.map((el) => ({
          ...el,
          label: el.name,
          value: el.id,
        }));
      } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        return [];
      }
    };

    const fetchDepartmentsAndWarehouses = async () => {
      if (
        user.role === "CLIENT" &&
        results.length > 0 &&
        results[0]?.data?.data?.[0]?.id
      ) {
        const clientCompanyId = results[0].data?.data?.[0]?.id;

        const [departments, warehouses] = await Promise.all([
          fetchData("departments", clientCompanyId),
          fetchData("warehouses", clientCompanyId),
        ]);

        setClientDepartments(departments);
        setClientWarehousesSearch(warehouses);
      }
    };

    fetchDepartmentsAndWarehouses();
  }, [user.role, results[0].data?.data?.[0]?.id]);

  const { data: departments } = useQuery({
    queryKey: ["departments", searchCriteria.clients],
    queryFn: async () => {
      if (searchCriteria.clients?.length <= 0) {
        return [];
      }

      // Create an array of promises for each axios request
      const axiosPromises = searchCriteria.clients.map(async (el) => {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: el.value,
            },
          }
        );

        const mapped = res.data?.data?.map((el) => ({
          ...el,
          label: el.name,
          value: el.id,
        }));

        return mapped;
      });

      // Wait for all promises to resolve
      const mappedResponses = await Promise.all(axiosPromises);

      // Flatten the array of responses
      const flattenedResponse = mappedResponses.flat();

      return flattenedResponse;
    },
  });

  const { data: clientWarehouses } = useQuery({
    queryKey: ["clientWarehouses", searchCriteria.clients],
    queryFn: async () => {
      if (searchCriteria.clients?.length <= 0) {
        return [];
      }

      // Create an array of promises for each axios request
      const axiosPromises = searchCriteria.clients.map(async (el) => {
        const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`, {
          params: {
            clientCompanyId: el.value,
          },
        });

        const mapped = res.data?.data?.map((el) => ({
          ...el,
          label: el.name,
          value: el.id,
        }));

        return mapped;
      });

      // Wait for all promises to resolve
      const mappedResponses = await Promise.all(axiosPromises);

      // Flatten the array of responses
      const flattenedResponse = mappedResponses.flat();

      return flattenedResponse;
    },
  });

  const clientField =
    user.role === "CLIENT"
      ? { tile: null, fieldName: null, options: null }
      : {
          tile: "CLIENTE",
          fieldName: "clients",
          options:
            // addTuttiOption(results[0].data?.data)?.map((el) => ({
            //   label: el.label ?? el.name,
            //   value: el.value ?? el.id,
            //   shouldSelectAll: el?.shouldSelectAll,
            // })) || [],
            options?.length === 0 && user.role === "CLIENTI"
              ? [{ label: user.name, value: user.id }]
              : options,
        };

  const searchDepartments =
    user.role === "CLIENT" ? clientDepartments : departments;
  const searchClientWarehouses =
    user.role === "CLIENT" ? clientWarehousesSearch : clientWarehouses;

  const searchInputs = [
    {
      tile: "FLAG",
      fieldName: "flag",
      options: [
        {
          label: "Tutti",
          value: "all",
          shouldSelectAll: true,
        },
        {
          label: "Solo con flag",
          value: true,
        },
        {
          label: "Solo senza flag",
          value: false,
        },
      ],
    },
    clientField,
    {
      tile: "DIPARTIMENTO",
      fieldName: "departments",
      options:
        addTuttiOption(searchDepartments)?.map((el) => ({
          label: el.label ?? el.name,
          value: el.value ?? el.id,
          shouldSelectAll: el?.shouldSelectAll,
        })) || [],
    },
    {
      tile: "MAGAZZINI PRESSO PREMIERE",
      fieldName: "premiere_magazines",
      options:
        addTuttiOption(results[1]?.data?.data)?.map((el) => ({
          label: el.label ?? el.name,
          value: el.value ?? el.id,
          shouldSelectAll: el?.shouldSelectAll,
        })) || [],
    },
    {
      tile: "MAGAZZINI CLIENTE",
      fieldName: "clients_magazines",
      options:
        addTuttiOption(searchClientWarehouses)?.map((el) => ({
          label: el.label ?? el.name,
          value: el.value ?? el.id,
          shouldSelectAll: el?.shouldSelectAll,
        })) || [],
    },
  ];
  return {
    isSearching,
    searchError,

    searchResults,
    searchCriteria,
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,
    setSearchCriteria,
    searchInputs,
    storeObjectFlag,
    search,
  };
};

export default useSearch;
