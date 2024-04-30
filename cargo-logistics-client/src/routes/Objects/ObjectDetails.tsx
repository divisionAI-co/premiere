import { useNavigate, useParams } from "react-router-dom";
import BarcodeImage from "../../assets/Barcode ON.svg";
import FlagSmall from "../../assets/FlagSmall.png";
import Barcode from "react-jsbarcode";
import QuickActions from "../../components/QuickActions";
import renderInput from "../../components/core/RenderInput";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import useObjectDetails from "./useObjectDetails";
import { useContext, useEffect } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import { enqueueSnackbar } from "notistack";
import TryAgain from "../../components/core/TryAgain";
import ObjectDetailsShimmering from "./ObjectDetailsShimmering";
import FilesInput from "../../components/core/FilesInput";
import FilesViewer from "../../components/core/FilesViewer";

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
    columns,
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
  } = useObjectDetails(typeId ?? "", enqueueSnackbar, navigate);

  if (isLoadingTypeDetails) {
    return <ObjectDetailsShimmering />;
  }

  if (typeDetailsError) {
    return <TryAgain retryFn={refetchTypeObjects} />;
  }

  return (
    <div className="my-18">
      {/* Quick Actions */}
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
          <div>Istanza:{" "}</div>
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
        <h1>{typeDetails?.label}</h1>
        <div className="flex flex-row gap-11">
          {/* Type and objects */}
          <div className="w-full">
            {/* Title */}
            <div className="flex flex-row gap-2 w-full justify-center items-center">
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
            </div>

            {showBarCode.typeBarcode && (
              <Barcode
                className="flex w-full justify-center"
                value={typeDetails?.eanCode}
                options={{ format: "code128" }}
                // @ts-expect-error-err
                renderer="svg"
              />
            )}

            {/* Type information */}
            <div className="flex flex-row gap-3">
              {/* Images */}
              <div className="grid grid-cols-2 gap-2 w-full">
                {Array.isArray(typeDetails?.images) &&
                  typeDetails.images.length > 0 ? (
                  typeDetails?.images.map((el) => {
                    return (
                      <img
                        key={el}
                        src={el.content ?? ImagePlaceholder}
                        alt="type_image"
                        className="w-[122px] h-[122px] border border-black object-cover"
                      />
                    );
                  })
                ) : (
                  <>
                    <img
                      src={ImagePlaceholder}
                      alt="type_image"
                      className="w-[122px] h-[122px] border border-black object-cover"
                    />
                    <img
                      src={ImagePlaceholder}
                      alt="type_image"
                      className="w-[122px] h-[122px] border border-black object-cover"
                    />
                    <img
                      src={ImagePlaceholder}
                      alt="type_image"
                      className="w-[122px] h-[122px] border border-black object-cover"
                    />
                    <img
                      src={ImagePlaceholder}
                      alt="type_image"
                      className="w-[122px] h-[122px] border border-black object-cover"
                    />
                  </>
                )}
              </div>
              {showTypeInputs ? (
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
                    onSave={isModifyingType ? editType : addNewType}
                  />
                </div>
              ) : (
                <div className="w-full flex flex-col items-start">
                  {/* Type details */}
                  <div>ID: {typeDetails?.eanCode}</div>
                  <div>Dimensions: {typeDetails?.dimensions}</div>
                  <div>Desrizione: {typeDetails?.description}</div>
                  <div>Tipo: {typeDetails?.quantityType?.[0]?.label}</div>
                </div>
              )}
            </div>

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
                  {typeDetails?.storageObjects?.map((row, index) => {
                    return (
                      <tr
                        key={index}
                        className={`mx-8 ${row.id == selectedObject.id ? "bg-gray-200" : ""
                          }`}
                        onClick={() => {
                          setSelectedObject({ ...row, index: index });
                        }}
                      >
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
                                  src={row[it.key] ?? ImagePlaceholder}
                                  alt=""
                                  className="w-6 h-6 border"
                                />
                              ) : (
                                row[it.key]
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Object Details */}
          <div>
            <div className="flex flex-row gap-2 w-full justify-center items-end">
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
                typeDetails?.storageObjects?.[selectedObject.index]?.eanCode && (
                  <Barcode
                    className="flex w-full justify-center"
                    value={
                      typeDetails?.storageObjects?.[selectedObject.index]?.eanCode
                    }
                    options={{ format: "code128" }}
                    // @ts-expect-error-err
                    renderer="svg"
                  />
                )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {/* {Array.isArray(
                typeDetails?.storageObjects?.[selectedObject.index]?.images
              ) && typeDetails?.storageObjects?.[selectedObject.index]?.images ? (
                typeDetails?.storageObjects?.[selectedObject.index]?.images.map(
                  (el) => {
                    return (
                      <img
                        src={el || ImagePlaceholder}
                        alt="istanza_image"
                        className="h-[122px] border border-black"
                      />
                    );
                  }
                )
              ) : (
              
              )} */}
            </div>
            <div>

              {
                showSeparate && selectedObject.quantity > 1 && (
                  <>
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
                        setShowSeparate(false)
                      }}
                      onSave={separateObject}
                    />
                  </>
                )
              }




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
                    if(typeDetails.quantityType.find(item => item.value === "MULTIPLE") && field.fieldName === "quantity" || field.fieldName !== "quantity") {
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
                      <div>
                        Code:{" "}
                        {
                          typeDetails?.storageObjects[selectedObject.index][item]
                            .code
                        }
                      </div>
                    );
                  }
                  if (item == "department") return;
                  return (
                    <div>
                      {item} :
                      {typeDetails?.storageObjects[selectedObject.index][item]}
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
