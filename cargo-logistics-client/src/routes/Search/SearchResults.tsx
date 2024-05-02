import Pagination from "../../components/core/Pagination";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import noteImg from "../../assets/noteIcon.png";
import { useNavigate } from "react-router-dom";
import { SearchResults as SearchResultsEnum, StorageObject } from "../../enum";
import { objectTypeColumns } from "../Objects/constants";

const SearchResults = ({
  searchResults,
  totalPages,
  pageNumber,
  articlesPerPage,
  setPageNumber,
  setArticlesPerPage,
  storeObjectFlag,
}: {
  searchResults: SearchResultsEnum;
  totalPages: number;
  pageNumber: number;
  articlesPerPage: number;
  setPageNumber: React.Dispatch<React.SetStateAction<number>>;
  setArticlesPerPage: React.Dispatch<React.SetStateAction<number>>;
  storeObjectFlag: (id: number, flag: boolean) => void
}) => {
  const navigate = useNavigate();

  return (
    <div className="ml-xl">
      {/* Title */}
      <h1 className="flex page-title text-2xl my-4">Oggetti</h1>

      {/* Pagination */}
      <Pagination
        totalPages={totalPages}
        pageNumber={pageNumber}
        articlesPerPage={articlesPerPage}
        setPageNumber={setPageNumber}
        setArticlesPerPage={setArticlesPerPage}
      />

      {/* Separate screen */}
      <div className="flex flex-col gap-5">
        {searchResults?.length ?
          <>
            {Array.isArray(searchResults) &&
            searchResults.map((item) => {
              return (
                <div
                  className="flex flex-row items-start gap-4 cursor-pointer"
                  onClick={() => {
                    navigate(`/objects/${item.id}`);
                  }}
                >
                  <img
                    src={item?.images?.[0] ?? ImagePlaceholder}
                    alt="object_type_image"
                    className="h-[122px] w-auto border border-black"
                  />
                  <div>
                    <h3>
                      {item.label}
                      {` [${item.eanCode}]`}
                    </h3>
                    {/* Table */}
                    <div className="mt-10">
                      <table className="min-w-full leading-normal">
                        <thead className="border-b-2 border-gray">
                          <tr>
                            {objectTypeColumns?.map((item) => {
                              return (
                                <th
                                  key={`bancali_table_column_name${item.label}`}
                                  className="pr-3 py-2 text-left text-xs font-bold tracking-wider"
                                >
                                  {item.label}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {Array.isArray(item.storageObject) &&
                            item?.storageObject?.map(
                              (row: StorageObject, index: number) => {
                                return (
                                  <>
                                    <tr key={index} className={`mx-8`}>
                                      {objectTypeColumns.map((it, ind) => {
                                        return (
                                          <td className="pr-2 text-left text-xs" key={`row_${ind}_cell`}>
                                            {it.key === "isFlagged" ? (
                                              <img
                                                src={row.flag ? FlagSelected : FlagSmall}
                                                alt=""
                                                className="width-6 h-6"
                                                onClick={(event) => {
                                                event.stopPropagation();
                                                    storeObjectFlag(row.id, !row.flag);
                                                }}
                                              />
                                            ) : it.key === "image" ? (
                                              <img
                                                src={row[it.key]}
                                                alt=""
                                                className="width-6 h-6 border"
                                              />
                                              ) : it.key === "note" ? (
                                              <img
                                                src={noteImg}
                                                alt=""
                                                width={15}
                                                height={15}
                                                className="w-6 h-6 border"
                                                data-tip={row[it.key]}
                                                title={row[it.key]}
                                              />
                                              ) : it.key === "entryDate" ? (
                                                  <>
                                                    {row[it.key]}
                                                  </>
                                              ) : (
                                                  <>
                                                    {it?.key2? (it?.key3? row?.[it.key]?.[it.key2]?.[it.key3] : row?.[it.key]?.[it.key2]) : row?.[it.key]}
                                                  </>
                                              )}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  </>
                                );
                              }
                            )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })}
          </> : 
          <div className="flex">
            Non sono presenti istanze associate a questo tipo.
          </div>
        }
      </div>
    </div>
  );
};

export default SearchResults;
