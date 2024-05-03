import React, { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import useObjects from "../../routes/Objects/useObjects";
import { enqueueSnackbar } from "notistack";
import SearchResults from "../../routes/Search/SearchResults";
import TryAgain from "../../components/core/TryAgain";

const FlaggedObjectsHandler = () => {
  const { storeObjectFlag } = useObjects(enqueueSnackbar);

  const [totalPages, setTotalPages] = useState(1);

  const [pageNumber, setPageNumber] = useState(1);
  const [articlesPerPage, setArticlesPerPage] = useState(10);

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
            page: pageNumber || undefined,
            pageSize: articlesPerPage || undefined,
            flag: true,
          },
        });

        setTotalPages(res?.data?.totalPages);

        return res?.data?.data;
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
      }
    },
    enabled: false,
  });

  if (isSearching) {
    return <div>Loading...</div>;
  }

  if (searchError) {
    return <TryAgain retryFn={search} />;
  }

  return (
    <SearchResults
      searchResults={searchResults}
      totalPages={totalPages}
      pageNumber={pageNumber}
      articlesPerPage={articlesPerPage}
      setPageNumber={setPageNumber}
      setArticlesPerPage={setArticlesPerPage}
      // @ts-expect-error-err
      storeObjectFlag={(id, flag) => storeObjectFlag(id, flag)}
      research={search}
      showQuickActions
    />
  );
};

export default FlaggedObjectsHandler;
