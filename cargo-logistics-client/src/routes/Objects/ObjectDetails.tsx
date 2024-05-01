import { useNavigate, useParams } from "react-router-dom";
import BarcodeImage from "../../assets/Barcode ON.svg";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import Barcode from "react-jsbarcode";
import QuickActions from "../../components/QuickActions";
import renderInput from "../../components/core/RenderInput";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import useObjectDetails from "./useObjectDetails";
import { useContext } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import noteImg from "../../assets/noteIcon.png";
import { enqueueSnackbar } from "notistack";
import TryAgain from "../../components/core/TryAgain";
import ObjectDetailsShimmering from "./ObjectDetailsShimmering";
import FilesInput from "../../components/core/FilesInput";
import FilesViewer from "../../components/core/FilesViewer";
import { objectTypeColumns } from "./constants";
import moment from "moment";

const ObjectDetails = () => {
  const { typeId } = useParams();

  const navigate = useNavigate();

  const { tabs } = useContext(Context);

  const {
    typeDetails,
    isLoadingTypeDetails,
    typeDetailsError,
    refetchTypeObjects,

    typeActions,
    typeFields,
    objectActions,
    objectFields,
    separateFields,
    handleInputChange,
    handleDimensionChange,
    showBarCode,
    setShowBarCode,
    showTypeInputs,
    setShowTypeInputs,
    showObjectInputs,
    setShowObjectInputs,
    setTypeInputValues,
    typeInputValues,

    addNewType,
    editType,

    addNewObject,
    editObject,

    objectInputValues,
    setObjectInputValues,

    selectedObject,
    setSelectedObject,

    showSeparate,
    setShowSeparate,

    isModifyingType,
    setIsModifyingType,

    isModifyingObject,
    setIsModifyingObject,

    handleTypeFilesChange,
    handleObjectTypeFilesChange,
    separateObject,
    storeObjectFlag,
  } = useObjectDetails(typeId ?? "", enqueueSnackbar, navigate);

  if (isLoadingTypeDetails) {
    return <ObjectDetailsShimmering />;
  }

  if (typeDetailsError) {
    return <TryAgain retryFn={refetchTypeObjects} />;
  }

  return (
    <div className="my-18">
      <div className="flex flex-row border-b-2 border-blue py-2">
        <div className="flex flex-row items-center gap-4 ml-xl">
          <div>Tipo:</div>
          <QuickActions
            hasBorderBottom={false}
            actions={
              tabs &&
              Array.isArray(tabs) &&
              // @ts-expect-error-err
              tabs?.find((item) => item.tabName === Tabs.OBJECTS)?.canEdit
                ? typeActions
                : undefined
            }
          />
          <div className="h-2 w-2 rounded-full bg-black"></div>
          <div>Istanza: </div>
          <QuickActions
            hasBorderBottom={false}
            actions={
              tabs &&
              Array.isArray(tabs) &&
              // @ts-expect-error-err
              tabs?.find((item) => item.tabName === Tabs.OBJECTS)?.canEdit
                ? objectActions
                : undefined
            }
          />
        </div>
      </div>

      <div className="ml-xl">
        <h1 className="flex page-title text-2xl my-4 ">{typeDetails?.label}</h1>
        <div className="flex flex-row gap-2">
          <div className="basis-2/3">
            <div className="border-b-2 border-gray mb-4 flex flex-row justify-center items-center">
              <h2>TIPO</h2>
              <img
                src={BarcodeImage}
                alt="barcode-icon"
                className="h-[33px] cursor-pointer"
                onClick={() => {
                  setShowBarCode((prev) => ({
                    ...prev,
                    typeBarcode: !prev.typeBarcode,
                  }));
                }}
              />
              {showBarCode.typeBarcode && (
                <Barcode
                  className="flex w-full justify-center"
                  value={typeDetails?.eanCode}
                  options={{ format: "code128" }}
                  // @ts-expect-error-err
                  renderer="svg"
                />
              )}
            </div>
            <div className="flex">
              <div className="basis-auto">
                {!showTypeInputs && (
                  <FilesViewer files={typeDetails?.images} limit={4} />
                )}
              </div>
              <div className="basis-1/2">
                {showTypeInputs ? (
                  <>
                    <FilesInput
                      preFilledFiles={typeDetails?.images}
                      limit={4}
                      onFilesChange={handleTypeFilesChange}
                    />

                    <div className="flex flex-col justify-center">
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
                        onSave={isModifyingType ? editType : addNewType}
                      />
                    </div>
                  </>
                ) : (
                  <div className="ml-4">
                    <div className="flex items-start">
                      <div className="basis-1/4 flex justify-start font-bold">
                        ID:
                      </div>
                      <div className="basis-3/4 flex justify-start">
                        {typeDetails?.eanCode}
                      </div>
                    </div>
                    <div className="flex items-start">
                      <div className="basis-1/4 flex justify-start font-bold">
                        Dimensions:
                      </div>
                      <div className="basis-3/4 flex justify-start">
                        {typeDetails?.dimensions}
                      </div>
                    </div>
                    <div className="flex items-start">
                      <div className="basis-1/4 flex justify-start font-bold">
                        Desrizione:
                      </div>
                      <div className="basis-3/4 flex justify-start">
                        {typeDetails?.description}
                      </div>
                    </div>
                    <div className="flex items-start">
                      <div className="basis-1/4 flex justify-start font-bold">
                        Tipo:
                      </div>
                      <div className="basis-3/4 flex justify-start">
                        {typeDetails?.quantityType?.[0]?.label}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="basis mt-10">
              {Array.isArray(typeDetails?.storageObjects) && (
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
                    {typeDetails?.storageObjects?.map((row, index) => {
                      row["magazine"] = row.pallet.location.warehouse.name;
                      row["position"] = row.pallet.location.coordinates;
                      row.entryDate = row.entryDate.includes(".")
                        ? moment(row.entryDate).format("DD/MM/YYYY")
                        : row.entryDate;
                      row.updatedAt = row.updatedAt.includes(".")
                        ? moment(row.updatedAt).format("DD/MM/YYYY")
                        : row.updatedAt;

                      return (
                        <>
                          <tr key={index} className={`mx-8`}>
                            {objectTypeColumns.map((it, ind) => {
                              return (
                                <td
                                  className={`pr-2 text-left text-xs ${
                                    selectedObject?.index === index &&
                                    "bg-gray-200"
                                  }`}
                                  key={`row_${ind}_cell`}
                                  onClick={() => {
                                    setSelectedObject({ ...row, index: index });
                                  }}
                                >
                                  {it.key === "isFlagged" ? (
                                    <img
                                      src={row.flag ? FlagSelected : FlagSmall}
                                      alt=""
                                      className="width-6 h-6 border"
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
                                  ) : (
                                    <>
                                      {it?.key2
                                        ? it?.key3
                                          ? row?.[it.key]?.[it.key2]?.[it.key3]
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
              )}
            </div>
          </div>
          <div className="basis-1/3">
            <div className="border-b-2 border-gray mb-4 flex flex-row justify-center items-center">
              <h2>ISTANZA</h2>
              <img
                src={BarcodeImage}
                alt="barcode-icon"
                className="h-[33px] cursor-pointer"
                onClick={() => {
                  setShowBarCode((prev) => ({
                    ...prev,
                    objectBarcode: !prev.objectBarcode,
                  }));
                }}
              />

              {showBarCode.objectBarcode &&
                typeDetails?.storageObjects?.[selectedObject.index]
                  ?.eanCode && (
                  <Barcode
                    className="flex w-full justify-center"
                    value={
                      typeDetails?.storageObjects?.[selectedObject.index]
                        ?.eanCode
                    }
                    options={{ format: "code128" }}
                    // @ts-expect-error-err
                    renderer="svg"
                  />
                )}
            </div>
            <div>
              {showSeparate && selectedObject.quantity > 1 && (
                <div className="mb-8">
                  {separateFields?.map((field) => {
                    return renderInput({
                      fieldName: field.fieldName,
                      value: objectInputValues[field.fieldName],
                      label: field.label,
                      fieldType: field.fieldType,
                      options: field.options,
                      handleInputChange: (e, key) => {
                        handleInputChange(e, key, true);
                      },
                      isInputRadio: field.isInputRadio,
                      pattern: field.pattern,
                    });
                  })}
                  <SaveCancelButtons
                    onCancel={() => {
                      setShowTypeInputs(false);
                      setTypeInputValues({});
                      setIsModifyingType(false);
                      setShowSeparate(false);
                    }}
                    onSave={separateObject}
                  />
                </div>
              )}

              {!showObjectInputs && (
                <FilesViewer files={selectedObject?.images} />
              )}

              {showObjectInputs ? (
                <>
                  <FilesInput
                    onFilesChange={handleObjectTypeFilesChange}
                    preFilledFiles={selectedObject?.images}
                  />
                  {objectFields?.map((field) => {
                    if (
                      (typeDetails.quantityType.find(
                        (item) => item.value === "MULTIPLE"
                      ) &&
                        field.fieldName === "quantity") ||
                      field.fieldName !== "quantity"
                    ) {
                      return renderInput({
                        fieldName: field.fieldName,
                        value: objectInputValues[field.fieldName],
                        label: field.label,
                        fieldType: field.fieldType,
                        options: field.options,
                        handleInputChange: (e, key) => {
                          handleInputChange(e, key, true);
                        },
                        isInputRadio: field.isInputRadio,
                        pattern: field.pattern,
                        disabled:
                          field?.dependsOn &&
                          !objectInputValues[field?.dependsOn]?.value,
                      });
                    }
                  })}
                  <SaveCancelButtons
                    onCancel={() => {
                      setObjectInputValues({});
                      setShowObjectInputs(false);
                      setIsModifyingObject(false);
                    }}
                    onSave={isModifyingObject ? editObject : addNewObject}
                  />
                </>
              ) : (
                Object.keys(
                  typeDetails?.storageObjects?.[selectedObject.index] || {}
                ).map((item) => {
                  if (item == "images" || item == "file") return;
                  if (item == "pallet") {
                    return (
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold">
                          {"Code".toUpperCase()} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index][
                              item
                            ].code
                          }
                        </div>
                      </div>
                    );
                  }
                  if (item == "flag") {
                    return (
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold">
                          {item.toUpperCase()} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {selectedObject.flag ? "true" : "false"}
                        </div>
                      </div>
                    );
                  }
                  if (item == "department") return;
                  return (
                    <div className="flex items-start">
                      <div className="basis-1/2 flex justify-start font-bold">
                        {item.toUpperCase()} :
                      </div>
                      <div className="basis-1/2 flex justify-start">
                        {
                          typeDetails?.storageObjects[selectedObject.index][
                            item
                          ]
                        }
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetails;
