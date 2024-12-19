import { enqueueSnackbar } from "notistack";
import { createRef, useContext, useMemo } from "react";
import Barcode from "react-jsbarcode";
import { useNavigate, useParams } from "react-router-dom";
import BarcodeImage from "../../assets/Barcode.png";
import FilesInput from "../../components/core/FilesInput";
import FilesViewer from "../../components/core/FilesViewer";
import renderInput from "../../components/core/RenderInput";
import TryAgain from "../../components/core/TryAgain";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import useClients from "../Client/useClients";
import { ObjectTable } from "./../../components/ObjectTable/objectTable";
import ObjectDetailsShimmering from "./ObjectDetailsShimmering";
import useObjectDetails from "./useObjectDetails";

const checkIfValuesArentValid = (data: string[], inputData: any) => {
  if (data?.length < 1) return false;

  for (let item of data) {
    if (!inputData[item]?.value) {
      return true;
    }
  }

  return false;
};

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
    barcode1,
    barcode2,

    magazines,

    shouldSaveObject,
  } = useObjectDetails(typeId ?? "", enqueueSnackbar, navigate);
  const formRef = createRef<HTMLFormElement>();
  const { clients } = useClients(enqueueSnackbar);

  const objectActionsToShow = useMemo(() => {
    if (!tabs || !Array.isArray(tabs)) {
      return undefined;
    }
    // @ts-expect-error-err
    return tabs?.find((item) => item.tabName === Tabs.OBJECTS)?.canEdit
      ? selectedObject.id
        ? objectActions
        : objectActions.filter((it) => !it.isDependentOnRowSelect)
      : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedObject]);

  if (isLoadingTypeDetails) {
    return <ObjectDetailsShimmering />;
  }

  if (typeDetailsError) {
    return <TryAgain retryFn={refetchTypeObjects} />;
  }
  const shouldDisplayFields =
    clients &&
    clients?.find(
      (x) =>
        x.label ===
        typeDetails?.storageObjects[selectedObject.index]?.department
          ?.clientCompany?.name
    )?.gucciShowroom;

  const shouldDisplayFieldsCreate =
    clients &&
    clients?.find((x) => x.label === objectInputValues.company?.label)
      ?.gucciShowroom;

  const specificFields = ["society", "reserved", "contactPerson"];

  const palletId =
    typeDetails?.storageObjects[selectedObject.index]?.pallet?.id;
  const code = typeDetails?.storageObjects[selectedObject.index]?.pallet?.code;
  const handleNavigate = () => {
    navigate(`/bancali/${palletId}`, { state: { bancaliCode: code } });
  };
  const position =
    typeDetails?.storageObjects[selectedObject.index]?.position !=
    "undefined, undefined"
      ? typeDetails?.storageObjects[selectedObject.index]?.position
      : "";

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
          <QuickActions hasBorderBottom={false} actions={objectActionsToShow} />
        </div>
      </div>

      <div className="ml-xl">
        <h1 className="flex page-title text-2xl my-4 ">{typeDetails?.label}</h1>
        <div className="flex flex-row gap-2">
          <div className="basis-2/3">
            <div className="border-b-2 border-gray mb-4 flex flex-row justify-center items-center h-[35px]">
              <h2>TIPO</h2>
              {!showTypeInputs && (
                <img
                  src={BarcodeImage}
                  alt="barcode-icon"
                  crossOrigin=""
                  className="h-[33px] cursor-pointer"
                  onClick={() => {
                    setShowBarCode((prev) => ({
                      ...prev,
                      typeBarcode: true,
                    }));
                  }}
                />
              )}
            </div>
            <div className="flex items-start text-start">
              {showBarCode.typeBarcode && (
                <div
                  ref={barcode1}
                  style={{ position: "absolute", top: "-500px" }}
                >
                  <Barcode
                    className="flex w-full justify-center"
                    value={typeDetails?.eanCode}
                    options={{
                      format: "code128",
                      displayValue: !showBarCode?.objectBarcode,
                    }}
                    // @ts-expect-error-err
                    renderer="svg"
                  />
                </div>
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
                    <div className="grid grid-cols-2">
                      <p className="font-bold text-left">ID:</p>
                      <p className="text-left">{typeDetails?.eanCode}</p>
                    </div>
                    <div className="grid grid-cols-2">
                      <p className="font-bold text-left">Dimensions:</p>
                      <p className="text-left">{typeDetails?.dimensions}</p>
                    </div>
                    <div className="grid grid-cols-2">
                      <p className="font-bold text-left">Desrizione:</p>
                      <p className="text-left">{typeDetails?.description}</p>
                    </div>
                    <div className="grid grid-cols-2">
                      <p className="font-bold text-left">Tipo:</p>
                      <p className="text-left">
                        {typeDetails?.quantityType?.[0]?.label}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="basis mt-10">
              <ObjectTable
                storageObjects={typeDetails?.storageObjects}
                selectedObject={selectedObject}
                setSelectedObject={(e) => {
                  setSelectedObject(e);
                  setShowObjectInputs(false);
                }}
                storeObjectFlag={storeObjectFlag}
              />
            </div>
          </div>
          <div className="basis-1/3">
            <div className="border-b-2 border-gray mb-4 flex flex-row justify-center items-center h-[35px]">
              <h2>ISTANZA</h2>
              {selectedObject?.pallet?.code ? (
                <img
                  src={BarcodeImage}
                  alt="barcode-icon"
                  crossOrigin=""
                  className="h-[33px] cursor-pointer"
                  onClick={() => {
                    setShowBarCode((prev) => ({
                      typeBarcode: true,
                      objectBarcode: true,
                    }));
                  }}
                />
              ) : null}
              {showBarCode.objectBarcode &&
                typeDetails?.storageObjects?.[selectedObject.index]?.id && (
                  <div
                    ref={barcode2}
                    style={{ position: "absolute", top: "-500px" }}
                  >
                    <Barcode
                      // className="flex w-full justify-center"
                      value={
                        typeDetails?.storageObjects?.[selectedObject.index]
                          ?.name
                      }
                      options={{
                        format: "code128",
                        text: `${typeDetails?.eanCode} - ${
                          typeDetails?.storageObjects?.[selectedObject?.index]
                            ?.name
                        }`,
                        fontSize: 14,
                        textMargin: 12,
                      }}
                      // @ts-expect-error-err
                      renderer="svg"
                    />
                  </div>
                )}
            </div>
            <div>
              {showSeparate && selectedObject.quantity > 1 && (
                <div className="mb-8">
                  <form
                    action="#"
                    ref={formRef}
                    onSubmit={(event) => event.preventDefault()}
                  >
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
                        required: field.required,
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
                      onSave={() => {
                        if (formRef.current?.checkValidity()) separateObject();
                      }}
                    />
                  </form>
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
                      if (
                        isModifyingObject &&
                        specificFields.includes(field.fieldName) &&
                        shouldDisplayFields === 0
                      ) {
                        return null;
                      } else if (
                        !isModifyingObject &&
                        specificFields.includes(field.fieldName) &&
                        shouldDisplayFieldsCreate === 0
                      ) {
                        return null;
                      }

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
                          (field?.dependsOn &&
                            !objectInputValues[field?.dependsOn]?.value) ||
                          (field?.dependsOnOtherFields &&
                            checkIfValuesArentValid(
                              field?.dependsOnOtherFields,
                              objectInputValues
                            )) ||
                          field.shouldDisable,
                      });
                    }
                  })}
                  <SaveCancelButtons
                    onCancel={() => {
                      setObjectInputValues({});
                      setShowObjectInputs(false);
                      setIsModifyingObject(false);
                    }}
                    onSave={() =>
                      shouldSaveObject
                        ? isModifyingObject
                          ? editObject()
                          : addNewObject()
                        : enqueueSnackbar(
                            "Devi selezionare bancale prima di salvare",
                            { variant: "info" }
                          )
                    }
                  />
                </>
              ) : (
                <>
                  {typeDetails?.storageObjects[selectedObject.index]?.name ? (
                    <div className="text-start">
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"ID"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.name
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Bancale"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          <span
                            onClick={handleNavigate}
                            className="cursor-pointer text-blue-500 hover:underline"
                          >
                            {
                              typeDetails?.storageObjects[selectedObject.index]
                                ?.pallet?.code
                            }
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Descrizione"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.description
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Ditta"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.department?.clientCompany?.name
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Dipartimento"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.department?.name
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"cdc"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.cdc
                          }
                        </div>
                      </div>
                      {shouldDisplayFields === 1 && (
                        <>
                          <div className="flex items-start">
                            <div className="basis-1/2 flex justify-start font-bold uppercase">
                              {"societa"} :
                            </div>
                            <div className="basis-1/2 flex justify-start">
                              {
                                typeDetails?.storageObjects[
                                  selectedObject.index
                                ]?.society
                              }
                            </div>
                          </div>
                          <div className="flex items-start">
                            <div className="basis-1/2 flex justify-start font-bold uppercase">
                              {"riservato"} :
                            </div>
                            <div className="basis-1/2 flex justify-start">
                              {
                                typeDetails?.storageObjects[
                                  selectedObject.index
                                ]?.reserved
                              }
                            </div>
                          </div>
                          <div className="flex items-start">
                            <div className="basis-1/2 flex justify-start font-bold uppercase">
                              {"referente"} :
                            </div>
                            <div className="basis-1/2 flex justify-start">
                              {
                                typeDetails?.storageObjects[
                                  selectedObject.index
                                ]?.contactPerson
                              }
                            </div>
                          </div>
                        </>
                      )}
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Quantità"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.quantity
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Stato"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.state
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Data Primo Ingresso"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.entryDate
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Provenienza"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.origin
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Ultimo aggiornamento"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {
                            typeDetails?.storageObjects[selectedObject.index]
                              ?.updatedAt
                          }
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Data Ultimo Movimento"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          <div>
                            {
                              typeDetails?.storageObjects[selectedObject.index]
                                ?.lastMovementDate
                            }
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Magazzino"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {typeDetails?.storageObjects[selectedObject.index]
                            ?.magazine
                            ? typeDetails?.storageObjects[selectedObject.index]
                                ?.magazine
                            : typeDetails?.storageObjects[selectedObject.index]
                                ?.warehouse?.name}
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Posizione"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {position ? position : ""}
                        </div>
                      </div>
                      <div className="flex items-start">
                        <div className="basis-1/2 flex justify-start font-bold uppercase">
                          {"Note"} :
                        </div>
                        <div className="basis-1/2 flex justify-start">
                          {typeDetails?.storageObjects[selectedObject.index]
                            ?.note
                            ? typeDetails?.storageObjects[selectedObject.index]
                                ?.note
                            : "-"}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-start mx-8 my-2">
        <span className="text-cl">
          Pezzi Totali:{" "}
          {typeDetails?.storageObjects
            ? typeDetails.storageObjects.reduce(
                (total, obj) => total + (obj.quantity || 0),
                0
              )
            : "-"}
        </span>
      </div>
    </div>
  );
};

export default ObjectDetails;
