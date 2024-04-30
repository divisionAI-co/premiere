import SearchIcon from "../../assets/Loupe OVER.svg";
import CheckboxOptions from "../../components/core/CheckBoxOptions";
import SearchResults from "./SearchResults";
import { SearchResults as SearchResultsEnum } from "../../enum";
import TryAgain from "../../components/core/TryAgain";
import { enqueueSnackbar } from "notistack";
import useSearch from "./useSearch";

const Search = () => {
  const {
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
  } = useSearch(enqueueSnackbar);

  if (isSearching) {
    return <div>Loading...</div>;
  }

  if (searchError) {
    return <TryAgain retryFn={search} />;
  }

  if (searchResults && Array.isArray(searchResults) && !searchCriteria.reset) {
    return (
      <SearchResults
        searchResults={searchResults as SearchResultsEnum}
        totalPages={totalPages}
        pageNumber={pageNumber}
        articlesPerPage={articlesPerPage}
        setPageNumber={setPageNumber}
        setArticlesPerPage={setArticlesPerPage}
      />
    );
  }

  return (
    <div className="ml-xl">
      {/* Title */}
      <h1 className="w-fit text-2xl my-4">Ricerca</h1>

      <div className="mt-28 flex flex-row gap-4">
        <input
          type="text"
          className="w-full px-4 border-2 border-blue rounded-full"
          onChange={(e) => {
            setSearchCriteria((prev) => ({ ...prev, input: e.target.value }));
          }}
        />
        <img
          src={SearchIcon}
          alt="Search Icon"
          className="h-[49px] cursor-pointer"
          onClick={() => {
            search();
          }}
        />
      </div>
      <div>
        {searchInputs?.map((criteria) => {
          return (
            <div>
              <h2>{criteria.tile}</h2>
              <CheckboxOptions
                label={criteria.tile}
                options={criteria.options}
                onBoxCheck={(value) => {
                  setSearchCriteria((prev) => ({
                    ...prev,
                    [criteria.fieldName]: value,
                  }));
                }}
                // @ts-expect-error-err
                selectedValues={searchCriteria[criteria.fieldName]}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Search;
