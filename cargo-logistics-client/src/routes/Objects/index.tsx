import Pagination from "../../components/core/Pagination";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import useObjects from "./useObjects";
import { useNavigate } from "react-router-dom";
import ObjectShimmering from "./ObjectShimmering";
import { enqueueSnackbar } from "notistack";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import QuickActions from "../../components/QuickActions";
import { Context } from "../../context";
import { useContext } from "react";
import useObjectDetails from "./useObjectDetails";
import { Tabs } from "../../enum";
import renderInput from "../../components/core/RenderInput";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import FilesInput from "../../components/core/FilesInput";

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
      <div className="ml-xl">
        <h1 className="flex page-title text-2xl my-4">Oggetti</h1>
        <div className="w-fit">
            {
              showTypeInputs && (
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
              )
            }

            {/* Pagination */}
            {
              !showTypeInputs && (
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
                                                        src={row.flag ? FlagSelected : FlagSmall}
                                                        alt=""
                                                        className="w-6 h-6 border"
                                                        onClick={(event) => {                                                   
                                                          event.stopPropagation()
                                                          storeObjectFlag(row.id, !row.flag)
                                                        }}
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
                </>
              )
            }
        </div>
      </div>
    </div>
  );
};

export default Objects;
