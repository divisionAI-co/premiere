import { format } from "date-fns";
import moment from "moment";
import { enqueueSnackbar } from "notistack";
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import FlagSelected from "../../assets/FlagIconSelected.png";
import FlagSmall from "../../assets/FlagSmall.png";
import ImagePdfPlaceholder from "../../assets/ImagePdfPlaceholder.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import noteImg from "../../assets/noteIcon.png";
import FilesInput from "../../components/core/FilesInput";
import Pagination from "../../components/core/Pagination";
import renderInput from "../../components/core/RenderInput";
import { TableObjectImage } from "../../components/ObjectTable/TableObjectImage";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import { objectTypeColumns } from "./constants";
import ObjectShimmering from "./ObjectShimmering";
import useObjectDetails from "./useObjectDetails";
import useObjects from "./useObjects";

const Objects = () => {
  const {
    // Objects data
    typesWithObjects,

    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,
    storeObjectFlag,
    // Loading
    isLoadingObjects,
  } = useObjects(enqueueSnackbar);
  const navigate = useNavigate();

  const {
    typeActions,
    showTypeInputs,
    typeFields,
    handleInputChange,
    handleDimensionChange,
    typeInputValues,
    setShowTypeInputs,
    setTypeInputValues,
    setIsModifyingType,
    addNewType,
    handleTypeFilesChange,
  } = useObjectDetails("", enqueueSnackbar, navigate);

  const { tabs } = useContext(Context);

  if (isLoadingObjects) {
    return <ObjectShimmering />;
  }
  return (
    <div>
      {/* Title */}
      {tabs?.find((item) => item.tabName === Tabs.OBJECTS)?.canEdit && (
        <QuickActions
          actions={
            tabs &&
            Array.isArray(tabs) &&
            // @ts-expect-error-err
            tabs?.find((item) => item.tabName === Tabs.OBJECTS)?.canEdit
              ? typeActions.filter((item) => item.id === "nuovo")
              : undefined
          }
        />
      )}
      <div className="ml-xl">
        <h1 className="flex page-title text-2xl my-4">Oggetti</h1>
        <div className="flex flex-col">
          {showTypeInputs && (
            <div className="flex flex-col justify-center">
              <FilesInput limit={4} onFilesChange={handleTypeFilesChange} />
              {typeFields?.map((field) => {
                return renderInput({
                  fieldName: field.fieldName,
                  value: typeInputValues[field.fieldName],
                  label: field.label,
                  fieldType: field.fieldType,
                  options: field.options,
                  handleInputChange,
                  handleDimensionChange,
                  isInputRadio: field.isInputRadio,
                  pattern: field?.pattern,
                });
              })}
              <SaveCancelButtons
                onCancel={() => {
                  setShowTypeInputs(false);
                  setTypeInputValues({});
                  setIsModifyingType(false);
                }}
                onSave={addNewType}
              />
            </div>
          )}

          {/* Pagination */}
          {!showTypeInputs && (
            <>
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
                typesWithObjects.length > 0 ? (
                  typesWithObjects.map((item) => {
                    return (
                      <div
                        key={item.id}
                        className="flex flex-row items-start gap-4 cursor-pointer"
                        onClick={() => {
                          navigate(`/objects/${item.id}`);
                        }}
                      >
                        <div className="h-[122px]  w-[122px] shrink-0 min-h-[122px] min-w-[122px]">
                          {item?.images?.[0]?.name.includes(".pdf") ? (
                            <a
                              href={item?.images?.[0]?.content}
                              target="_blank"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <img
                                src={ImagePdfPlaceholder}
                                alt="type_image"
                                className="w-[100px] h-[100px] border border-black object-cover"
                              />
                            </a>
                          ) : (
                            <img
                              src={
                                item?.images?.[0]?.content ?? ImagePlaceholder
                              }
                              crossOrigin=""
                              alt="object_type_image"
                              className="h-[122px]  w-[122px] object-cover border border-black"
                            />
                          )}
                        </div>
                        <div className="flex flex-col justify-start">
                          <h3 className="flex font-bold">
                            {item?.storageObjects?.length
                              ? `${item?.storageObjects?.length} x `
                              : ""}
                            {item.label}
                            {` [${item.eanCode}]`}
                          </h3>
                          {/* Table */}
                          {Array.isArray(item.storageObjects) &&
                          item.storageObjects.length > 0 ? (
                            <div className="mt-1">
                              <table className="min-w-full leading-normal">
                                <thead className="border-b-2 border-gray">
                                  <tr>
                                    {objectTypeColumns?.map((item) => {
                                      return (
                                        <th
                                          key={`bancali_table_column_name${item.label}`}
                                          className="pr-3 py-2 text-left text-xs tracking-wider"
                                        >
                                          {item.label}
                                        </th>
                                      );
                                    })}
                                  </tr>
                                </thead>
                                <tbody>
                                  {item?.storageObjects?.map((row, index) => {
                                    row.entryDate = row.entryDate.includes(".")
                                      ? moment(row.entryDate).format(
                                          "DD/MM/YYYY"
                                        )
                                      : row.entryDate;
                                    row.updatedAt = row.updatedAt.includes(".")
                                      ? moment(row.updatedAt).format(
                                          "DD/MM/YYYY"
                                        )
                                      : row.updatedAt;
                                    try {
                                      row.lastMovementDate =
                                        row.lastMovementDate
                                          ? format(
                                              new Date(row.lastMovementDate),
                                              "dd/MM/yyyy"
                                            )
                                          : row.lastMovementDate;
                                    } catch (error) {
                                      row.lastMovementDate =
                                        row.lastMovementDate;
                                    }
                                    row["magazine"] =
                                      row?.pallet?.location?.warehouse.name;
                                    row["position"] = row.pallet
                                      ? `${row?.pallet?.location?.coordinates}${
                                          row?.pallet?.location.coordinates !==
                                          ""
                                            ? ","
                                            : ""
                                        } ${
                                          row?.pallet?.location.warehouse.name
                                        }`
                                      : `${row?.warehouse?.name}`;

                                    return (
                                      <>
                                        <tr
                                          key={`${index}_${row.id}`}
                                          className={`mx-8`}
                                        >
                                          {objectTypeColumns.map((it, ind) => {
                                            return (
                                              <td
                                                className="pr-2 text-left text-xs"
                                                key={`row_${ind}_cell_${row.id}`}
                                              >
                                                {it.key === "isFlagged" ? (
                                                  <img
                                                    src={
                                                      row.flag
                                                        ? FlagSelected
                                                        : FlagSmall
                                                    }
                                                    crossOrigin=""
                                                    alt=""
                                                    className="w-5 h-5 border"
                                                    onClick={(event) => {
                                                      event.stopPropagation();
                                                      storeObjectFlag(
                                                        row.id,
                                                        !row.flag
                                                      );
                                                    }}
                                                  />
                                                ) : it.key === "images" ? (
                                                  <TableObjectImage
                                                    storageObject={
                                                      row[it.key]?.[0]
                                                    }
                                                  />
                                                ) : it.key === "note" ? (
                                                  <img
                                                    src={noteImg}
                                                    alt=""
                                                    width={15}
                                                    height={15}
                                                    crossOrigin=""
                                                    className="w-5 h-5 border"
                                                    data-tip={row[it.key]}
                                                    title={row[it.key]}
                                                  />
                                                ) : (
                                                  <>
                                                    {it?.key2
                                                      ? it?.key3
                                                        ? row?.[it.key]?.[
                                                            it.key2
                                                          ]?.[it.key3]
                                                        : row?.[it.key]?.[
                                                            it.key2
                                                          ]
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
                            </div>
                          ) : (
                            <div>
                              Non sono presenti istanze associate a questo tipo.
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div>There are no types present!</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Objects;
