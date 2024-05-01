import { useContext, useEffect, useMemo, useState } from "react";
import { Context } from "../../context";
import { addTuttiOption, removeTuttiOption } from "../../helpers";
import { useQueries, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { SearchResults as SearchResultsEnum } from "../../enum";
import { EnqueueSnackbar } from "notistack";

const useSearch = (enqueueSnackbar: EnqueueSnackbar) => {
    const [totalPages, setTotalPages] = useState(1);

    const [pageNumber, setPageNumber] = useState(1);
    const [articlesPerPage, setArticlesPerPage] = useState(10);

    const { searchCriteria, setSearchCriteria } = useContext(Context);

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
                        name: searchCriteria.input,
                    },
                });

                setTotalPages(res?.data?.totalPages);

                setSearchCriteria((prev) => ({ ...prev, reset: false }));

                return res?.data?.data as SearchResultsEnum;
            } catch (error) {
                enqueueSnackbar(
                    // @ts-expect-error-error
                    (error?.response?.data || error?.message || "Something went wrong") +
                    " | Trying to search",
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

    useEffect(() => {
        console.log('here')
        if (
            (searchCriteria.input ||
                searchCriteria.clients?.length > 0 ||
                searchCriteria.departments?.length > 0 ||
                searchCriteria.flag?.length > 0 ||
                searchCriteria.clients_magazines?.length > 0 ||
                searchCriteria.premiere_magazines?.length > 0) &&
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

    const { data: departments } = useQuery({
        queryKey: ["departments", searchCriteria.clients],
        queryFn: async () => {
            if (searchCriteria.clients?.length <= 0) {
                return [];
            }

            // Create an array of promises for each axios request
            const axiosPromises = searchCriteria.clients.map(async el => {
                const res = await axios.get(`${process.env.REACT_URI}/api/departments`, {
                    params: {
                        clientCompanyId: el.value,
                    },
                });

                const mapped = res.data?.data?.map(el => ({
                    ...el,
                    label: el.name,
                    value: el.id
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
            const axiosPromises = searchCriteria.clients.map(async el => {
                const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`, {
                    params: {
                        clientCompanyId: el.value,
                    },
                });

                const mapped = res.data?.data?.map(el => ({
                    ...el,
                    label: el.name,
                    value: el.id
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
                    value: "flag_only",
                },
                {
                    label: "Solo senza flag",
                    value: "without_flag",
                },
            ],
        },
        {
            tile: "CLIENTE",
            fieldName: "clients",
            options:
                addTuttiOption(results[0].data?.data)?.map((el) => ({
                    label: el.label ?? el.name,
                    value: el.value ?? el.id,
                })) || [],
        },
        {
            tile: "Dipartimento",
            fieldName: "departments",
            options:
                addTuttiOption(departments)?.map(el => ({
                    label: el.label ?? el.name,
                    value: el.value ?? el.id
                })) || []
        },
        {
            tile: "MAGAZZINI PREMIERE",
            fieldName: "premiere_magazines",
            options:
                addTuttiOption(results[1]?.data?.data)?.map((el) => ({
                    label: el.label ?? el.name,
                    value: el.value ?? el.id,
                })) || [],
        },
        {
            tile: "MAGAZZINI CLIENTE",
            fieldName: "clients_magazines",
            options:
                addTuttiOption(clientWarehouses)?.map(el => ({
                    label: el.label ?? el.name,
                    value: el.value ?? el.id
                })) || []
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

        search,
    };
};

export default useSearch;
