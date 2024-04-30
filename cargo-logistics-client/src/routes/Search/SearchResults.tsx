import Pagination from "../../components/core/Pagination";
import FlagSmall from "../../assets/FlagSmall.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import noteImg from "../../assets/noteIcon.png";
import { useNavigate } from "react-router-dom";
import { SearchResults as SearchResultsEnum, StorageObject } from "../../enum";

const SearchResults = ({
  searchResults,
  totalPages,
  pageNumber,
  articlesPerPage,
  setPageNumber,
  setArticlesPerPage,
}: {
  searchResults: SearchResultsEnum;
  totalPages: number;
  pageNumber: number;
  articlesPerPage: number;
  setPageNumber: React.Dispatch<React.SetStateAction<number>>;
  setArticlesPerPage: React.Dispatch<React.SetStateAction<number>>;
}) => {
  const navigate = useNavigate();

  const columns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Im",
      key: "image",
    },
    {
      label: "N",
      key: "note",
    },
    {
      label: "Codice",
      key: "code",
    },
    {
      label: "Data",
      key: "date",
    },
    {
      label: "Magazzino",
      key: "magazine",
    },
    {
      label: "Campata",
      key: "position",
    },
  ];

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
        {searchResults &&
          Array.isArray(searchResults) &&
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
                    <table>
                      <thead>
                        <tr>
                          {columns?.map((item) => {
                            return (
                              <th
                                key={`bancali_table_column_name${item.label}`}
                                className="mx-8"
                              >
                                {item.label}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {Array.isArray(item.storageObjects) &&
                          item?.storageObjects?.map(
                            (row: StorageObject, index: number) => {
                              return (
                                <>
                                  <tr key={index} className={`mx-8`}>
                                    {columns.map((it, ind) => {
                                      return (
                                        <td key={`row_${ind}_cell`}>
                                          {it.key === "isFlagged" ? (
                                            <img
                                              src={FlagSmall}
                                              alt=""
                                              className="width-6 h-6 border"
                                            />
                                          ) : it.key === "image" ? (
                                            <img
                                              // @ts-expect-error-error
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
                                          ) : (
                                            // @ts-expect-error-error
                                            row[it.key]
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
      </div>
    </div>
  );
};

export default SearchResults;
