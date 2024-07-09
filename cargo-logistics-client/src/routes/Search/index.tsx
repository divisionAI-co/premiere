import SearchIcon from "../../assets/Loupe.png";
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
    storeObjectFlag,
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
        searchResults={searchResults as unknown as SearchResultsEnum}
        totalPages={totalPages}
        pageNumber={pageNumber}
        articlesPerPage={articlesPerPage}
        setPageNumber={setPageNumber}
        setArticlesPerPage={setArticlesPerPage}
        storeObjectFlag={(id, flag) => storeObjectFlag(id.toString(), flag)}
        research={search}
      />
    );
  }
  const handleClick = async () => {
    await search();
    setPageNumber(1);
  }

  return (
    <div className="ml-xl mt-8">
      <h1 className="flex page-title text-2xl my-4">Ricerca</h1>
      <div className="flex flex-row gap-4 mx-xl my-8">
        <input
          type="text"
          className="w-full px-4 border-2 border-blue rounded-full"
          placeholder="Search by name, description, ean code, pallet code or pallet location coordinates"
          onChange={(e) => {
            setSearchCriteria((prev) => ({ ...prev, input: e.target.value }));
          }}
        />
        <img
          src={SearchIcon}
          alt="Search Icon"
          className="h-[49px] cursor-pointer"
          onClick={handleClick}
          crossOrigin=''
        />
      </div>
      <div className="flex flex-wrap flex-col mx-xl px-2 my-8">
        {searchInputs?.map((criteria) => {
          return (
            <div className="mb-4">
              {criteria.tile !== null ? <h2 className="flex border-b-2">{criteria.tile}</h2> : null}
              <CheckboxOptions
                label={""}
                isRow={true}
                options={criteria.options}
                onBoxCheck={(value) => {
                  setSearchCriteria((prev) => ({
                    ...prev,
                    [criteria.fieldName]: value,
                  }));
                }}
                type={criteria.isRadio ? "RADIO" : "CHECKBOX"}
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
