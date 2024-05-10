import { useLocation, useNavigate, useParams } from "react-router-dom";
import Pagination from "../../components/core/Pagination";
import { enqueueSnackbar } from "notistack";
import useBancaliDetails from "./useBancaliDetails";
import TryAgain from "../../components/core/TryAgain";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import FlagSmall from "../../assets/FlagSmall.png";
import { objectTypeColumns } from "../Objects/constants";
import noteImg from "../../assets/noteIcon.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import QuickActions from "../../components/QuickActions";

const BancaliDetails = () => {
  const navigate = useNavigate();
  const { bancaliId } = useParams();
  const location = useLocation();

  const {
    // Objects data
    typesWithObjects,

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
    <>
      <QuickActions
        actions={[
          {
            label: 'Indietro',
            onClick: () => navigate("/bancali")
          }
        ]}
      />

      {/* Title */}
      <h1 className="flex page-title text-2xl my-4 ml-xl">Bancali {location.state?.bancaliCode ?? bancaliId}</h1>

      <div className="flex flex-col items-start justify-start ml-xl">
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
          typesWithObjects.length > 0 ? (
            typesWithObjects.map((item) => {
              return (
                <div
                  className="flex flex-row items-start gap-4 cursor-pointer"
                  onClick={() => {
                    navigate(`/objects/${item.id}`);
                  }}
                >
                  <img
                    src={item?.image ?? ImagePlaceholder}
                    alt="object_type_image"
                    className="h-[122px] w-[122px] object-contain border border-black"
                  />
                  <div>
                    <h3 className="flex font-bold">
                      {item.label}
                      {` [${item.eanCode}]`}
                    </h3>
                    {/* Table */}
                    <div className="mt-10">
                      {Array.isArray(item.storageObjects) ? (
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
                            {Array.isArray(item.storageObjects) &&
                              item?.storageObjects?.map((row, index: number) => {
                                row.position = `${row.pallet.location.coordinates}, ${row.pallet.location.warehouse.name}`;
                                return (
                                  <>
                                    <tr key={index} className={`mx-8`}>
                                      {objectTypeColumns.map((it, ind) => {
                                        return (
                                          <td
                                            className="pr-2 text-left text-xs"
                                            key={`row_${ind}_cell`}
                                          >
                                            {it.key === "isFlagged" ? (
                                              <img
                                                src={
                                                  row.flag
                                                    ? FlagSelected
                                                    : FlagSmall
                                                }
                                                alt=""
                                                className="width-6 h-6"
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
                                              <>{row[it.key]}</>
                                            ) : (
                                              <>
                                                {it?.key2
                                                  ? it?.key3
                                                    ? row?.[it.key]?.[it.key2]?.[
                                                        it.key3
                                                      ]
                                                    : row?.[it.key]?.[it.key2]
                                                  : row?.[it.key]}
                                              </>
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
                      ) : (
                        <div>There are no instances in this pallet.</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div>No objects in this Pallet</div>
          )}
        </div>
      </div>
    </>
  );
};

export default BancaliDetails;
