import Pagination from "../../components/core/Pagination";
import FlagSmall from "../../assets/FlagSmall.png";
import useObjects from "./useObjects";
import { useNavigate } from "react-router-dom";
import ObjectShimmering from "./ObjectShimmering";
import { enqueueSnackbar } from "notistack";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";

const Objects = () => {
  const {
    // Objects data
    typesWithObjects,

    columns,

    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingObjects,
  } = useObjects(enqueueSnackbar);

  const navigate = useNavigate();

  if (isLoadingObjects) {
    return <ObjectShimmering />;
  }

  return (
    <div>
      {/* Title */}
      <h1 className="w-fit text-2xl my-8 ml-4">Oggetti</h1>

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
        {typesWithObjects &&
          Array.isArray(typesWithObjects) &&
          typesWithObjects.map((item) => {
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
                          item?.storageObjects?.map((row, index) => {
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
                                            className="w-6 h-6 border"
                                          />
                                        ) : it.key === "image" ? (
                                          <img
                                            src={row[it.key]}
                                            alt=""
                                            className="w-6 h-6 border"
                                          />
                                        ) : (
                                          // @ts-expect-error-err
                                          row[it.key]
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              </>
                            );
                          })}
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

export default Objects;
