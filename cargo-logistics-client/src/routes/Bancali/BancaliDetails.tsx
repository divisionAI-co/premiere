import { useNavigate, useParams } from "react-router-dom";
import Pagination from "../../components/core/Pagination";
import { enqueueSnackbar } from "notistack";
import useBancaliDetails from "./useBancaliDetails";
import TryAgain from "../../components/core/TryAgain";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import FlagSmall from "../../assets/FlagSmall.png";
import noteImg from "../../assets/noteIcon.png";

const BancaliDetails = () => {
  const navigate = useNavigate();
  const { bancaliId } = useParams();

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

    // Error
    errorFetchingObjects,

    // Refetch
    refetchObjects,
  } = useBancaliDetails(bancaliId, enqueueSnackbar);

  if (isLoadingObjects) {
    return <div>Loading...</div>;
  }

  if (errorFetchingObjects) {
    return <TryAgain retryFn={refetchObjects} />;
  }

  return (
    <div className="w-full items-start justify-start flex flex-col mt-8 ml-xl">
      <div onClick={() => navigate("/bancali")} className="text-blue">
        Indietro
      </div>

      {/* Title */}
      <h1 className="text-2xl my-4">Bancali {bancaliId}</h1>

      {/* Pagination */}
      <Pagination
        totalPages={totalPages}
        pageNumber={pageNumber}
        articlesPerPage={articlesPerPage}
        setPageNumber={setPageNumber}
        setArticlesPerPage={setArticlesPerPage}
      />

      {/* Table contents */}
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
                                            className="width-6 h-6 border"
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
                                        ) : (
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

export default BancaliDetails;
