import { useLocation, useNavigate, useParams } from "react-router-dom";
import Input from "../../components/core/Input";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import useMagazineDetails, { Types, positionTypes } from "./useMagazineDetails";
import { createRef, useContext, useEffect, useMemo } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import { enqueueSnackbar } from "notistack";
import MagazineDetailsShimmering from "./MagazineDetailsShimmering";
import TryAgain from "../../components/core/TryAgain";
import FilesInput from "../../components/core/FilesInput";
import FilesViewer from "../../components/core/FilesViewer";
import FlagSmall from "../../assets/FlagSmall.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import Select from "../../components/core/Select/index";
import noteImg from "../../assets/noteIcon.png";
import { toInteger } from "lodash";

const MagazineDetails = () => {
  const navigate = useNavigate();
  const params = useParams();

  const { magazziniId } = params;

  const { user } = useContext(Context);
  const { tabs } = useContext(Context);

  const {
    // QuickActions
    actions,
    // Data
    positions,
    columns,

    selectedRow,
    setSelectedRow,
    setLeftValue,
    setRightValue,

    showInputs,
    setShowInputs,
    isModifying,

    formFields,
    editFields,
    clients,
    handleEditInputChange,

    // Actions
    addNewPosition,
    editPosition,

    // Loading
    isLoadingDetails,

    // Error
    detailsError,

    // Retry
    refetchPositions,
    formFieldsBase,
    handleFileChanges,
    pallets,
  } = useMagazineDetails(enqueueSnackbar, magazziniId);

  const location = useLocation();
  const formRef = createRef<HTMLFormElement>();
  const queryParams = new URLSearchParams(location.search);
  const magazineName = queryParams.get("magazineName");
  const relevantFields = [
    "mqBillable",
    "cdc",
    "note",
    "monthlyCost",
    "clientToInvoice",
    "FATTURAZIONE",
  ];

  useEffect(() => {
    if (formFields && formFields.rightNeighbour !== undefined) {
      // Only update state if the value is different
      setRightValue(formFields.rightNeighbour.value || "");
    }

    if (formFields && formFields.leftNeighbour !== undefined) {
      // Only update state if the value is different
      setLeftValue(formFields.leftNeighbour.value || "");
    }
  }, [formFields?.rightNeighbour, formFields?.leftNeighbour]);

  const actionsToShow = useMemo(() => {
    if (!tabs || !Array.isArray(tabs)) {
      return [actions?.[0]];
    }
    // @ts-expect-error-err
    return tabs?.find((item) => item.tabName === Tabs.MAGAZINES)?.canEdit
      ? selectedRow?.toString()
        ? actions
        : actions.filter((it) => !it.isDependentOnRowSelect)
      : [actions?.[0]];
  }, [selectedRow, tabs, actions]);

  if (isLoadingDetails) {
    return <MagazineDetailsShimmering />;
  }

  if (detailsError) {
    return (
      <TryAgain
        retryFn={() => {
          refetchPositions();
        }}
      />
    );
  }

  const filteredColumns = columns.filter((column) => {
    if (column.key === "mqBillable" && user.role !== "ADMIN") {
      return false;
    }
    return true;
  });

  const filterPositions = (
    positions: any,
    selectedRowId: any,
    rightNeighbourValue: any,
    leftNeighbourValue: any,
    field: any
  ) => {
    return positions.filter((position: any) => {
      if (position.value === selectedRowId) {
        return false;
      }

      if (
        field.name === "leftNeighbour" &&
        position.value === rightNeighbourValue
      ) {
        return false;
      }

      if (
        field.name === "rightNeighbour" &&
        position.value === leftNeighbourValue
      ) {
        return false;
      }

      return true;
    });
  };

  const handleNavigate = (palletId: string, code: string) => {
    navigate(`/bancali/${palletId}`, { state: { bancaliCode: code } });
  };

  return (
    <div>
      <QuickActions actions={actionsToShow} />
      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">{magazineName ?? ""}</h1>

        {/* Separate in screen in 2 parts */}
        <div className="flex flex-row gap-4 justify-between">
          {/* Left Side */}
          <div className="basis-3/4">
            <h2 className="text-xl page-subtitle">Posizioni</h2>
            {/* Table */}
            <div className="mt-5">
              <table className="min-w-full leading-normal">
                <thead className="border-b-2 border-gray">
                  <tr>
                    {filteredColumns?.map((item) => {
                      return (
                        <th
                          key={item.key}
                          className="pr-3 py-2 text-left text-xs font-bold tracking-wider"
                        >
                          {item.label}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(positions) && positions.length > 0 ? (
                    positions?.map((row, index) => {
                      return (
                        <>
                          <tr
                            key={index}
                            className={`mx-8 w-full cursor-pointer ${
                              selectedRow === index && "bg-gray-200"
                            }`}
                            onClick={() => {
                              setShowInputs(false);
                              setSelectedRow(index);
                            }}
                          >
                            {filteredColumns.map((it, ind) => {
                              const palletsId = row.pallet?.map(
                                (pallet) => pallet.id
                              );
                              const palletsMqEffective =
                                pallets &&
                                pallets
                                  ?.filter((x) => palletsId.includes(x.id))
                                  .map((x) => toInteger(x.mqEffective))
                                  .reduce((a, b) => a + b, 0);
                              const palletsMqBillable =
                                pallets &&
                                pallets
                                  ?.filter((x) => palletsId.includes(x.id))
                                  .map((x) => toInteger(x.mqBillable))
                                  .reduce((a, b) => a + b, 0);
                              return (
                                <td
                                  className="py-2 text-left text-xs"
                                  key={`row_${ind}_cell`}
                                >
                                  {it.key === "isFlagged" ? (
                                    <img
                                      src={FlagSmall}
                                      alt=""
                                      crossOrigin=""
                                      className="w-5 h-5"
                                    />
                                  ) : it.key === "images" ? (
                                    <img
                                      src={
                                        row[it.key]?.[0]?.content ||
                                        ImagePlaceholder
                                      }
                                      alt=""
                                      className="w-5 h-5 border"
                                    />
                                  ) : it.key === "note" ? (
                                    row?.[it.key] ? (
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
                                      ""
                                    )
                                  ) : it.key === "type" ? (
                                    row?.[it.key] === "Area Libera comune" ? (
                                      "Ac"
                                    ) : row?.[it.key] ===
                                      "Area Libera a forfait" ? (
                                      "Fr"
                                    ) : row?.[it.key] === "Area organizzata" ? (
                                      "Or"
                                    ) : (
                                      ""
                                    )
                                  ) : it.key === "entryDate" ? (
                                    <>{row[it.key]}</>
                                  ) : it.key === "pallet" &&
                                    it.label === "Contiene" ? (
                                    row?.type === "Area organizzata" ? (
                                      row[it.key][0]?.dimension === "4" ? (
                                        `${row[it.key]?.[0]?.[it.key2]}+`
                                      ) : (
                                        row[it.key]?.[0]?.[it.key2]
                                      )
                                    ) : row?.type === "Area Libera comune" ||
                                      row?.type === "Area Libera a forfait" ? (
                                      row[it.key]?.length > 1 ? (
                                        <>{row[it.key]?.[0]?.[it.key2]}*</>
                                      ) : (
                                        row[it.key]?.[0]?.[it.key2]
                                      )
                                    ) : (
                                      row[it.key]?.[0]?.[it.key2]
                                    )
                                  ) : (it.key === "pallet" &&
                                      it.label === "Dip.") ||
                                    it.label === "Prop." ? (
                                    row[it.key] && row[it.key].length > 0 ? (
                                      row[it.key][0][it.key2]
                                    ) : (
                                      ""
                                    )
                                  ) : it.key === "code" ? (
                                    <div
                                      className={`${
                                        row?.isLocationFull
                                          ? "text-red-600 font-semibold"
                                          : "text-green-600 font-semibold"
                                      }`}
                                    >
                                      {row?.[it.key]}
                                    </div>
                                  ) : it.key === "mqEffective" ? (
                                    <div>
                                      {palletsMqEffective > 0
                                        ? `${palletsMqEffective}/${row.mqEffective}`
                                        : row.mqEffective}
                                    </div>
                                  ) : it.key === "mqBillable" ? (
                                    <div>
                                      {palletsMqBillable > 0
                                        ? `${palletsMqBillable}/${row.mqBillable}`
                                        : row.mqBillable}
                                    </div>
                                  ) : (
                                    // Other cases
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
                    })
                  ) : (
                    <div>There are no positions yet for this Magazine</div>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="basis-1/4">
            {/* Right Side */}
            {(selectedRow?.toString() || showInputs) && (
              <div>
                <h2 className="text-xl page-subtitle mb-4">
                  {showInputs && !isModifying
                    ? "Nuove Posizione"
                    : positions[selectedRow]?.code
                    ? positions[selectedRow]?.code
                    : ""}
                </h2>

                <div>
                  {/* add here to input to add images */}
                  {showInputs ? (
                    <FilesInput
                      limit={2}
                      onFilesChange={handleFileChanges}
                      preFilledFiles={positions[selectedRow]?.images}
                    />
                  ) : (
                    <FilesViewer
                      limit={2}
                      files={positions[selectedRow]?.images}
                    />
                  )}

                  {/* <img
                      src={positions[selectedRow]?.image}
                      alt="Image for magazine"
                      className="max-w-[123px]"
                    /> */}
                </div>

                {showInputs ? (
                  <div className="flex flex-col">
                    <form
                      action="#"
                      ref={formRef}
                      onSubmit={(event) => event.preventDefault()}
                    >
                      {/* Input types */}
                      {formFieldsBase.map((field, index) => {
                        if (
                          relevantFields.includes(field.name) &&
                          formFields["type"]?.value === positionTypes[2].value
                        ) {
                          return null;
                        }

                        if (field.label === "DIVIDER") {
                          if (
                            relevantFields.includes(field.name) &&
                            formFields["type"]?.value === positionTypes[2].value
                          ) {
                            return;
                          }
                          return (
                            <div className="border-b-2 border-gray-600 my-2">
                              {" "}
                              {field.name}
                            </div>
                          );
                        }
                        if (field.type === Types.TEXT) {
                          return (
                            <Input
                              key={field.name}
                              inputName={field.name}
                              type="text"
                              label={field.label}
                              value={
                                field.name === "mqEffective" &&
                                formFields["type"]?.value ===
                                  positionTypes[2].value
                                  ? 1
                                  : formFields[field.name]
                              }
                              onChange={handleEditInputChange}
                              pattern={field.pattern}
                              required={field.required}
                              disabled={
                                ((field.name === "cdc" ||
                                  field.name === "monthlyCost") &&
                                  formFields["type"]?.value !==
                                    positionTypes[0].value) ||
                                (field.name === "mqEffective" &&
                                  formFields["type"]?.value ===
                                    positionTypes[2].value)
                              }
                            />
                          );
                        } else if (field.type === Types.SELECTION) {
                          if (
                            (field.name === "rightNeighbour" ||
                              field.name === "leftNeighbour") &&
                            formFields["type"]?.value !== positionTypes[2].value
                          ) {
                            return null;
                          }

                          return (
                            <Select
                              key={field.name}
                              name={field.name}
                              label={field.label}
                              selectedOption={formFields[field.name]}
                              options={field.options}
                              onOptionSelect={(e) => {
                                handleEditInputChange(e);
                              }}
                              disabled={
                                (field.name === "prefferedClient" &&
                                  formFields["type"]?.value ===
                                    positionTypes[0].value) ||
                                (field.name === "clientToInvoice" &&
                                  formFields["type"]?.value !==
                                    positionTypes[0].value)
                              }
                              required={field.required}
                              onFocus={field.onFocus}
                            />
                          );
                        }
                      })}
                      <SaveCancelButtons
                        onCancel={() => {
                          setShowInputs(false);
                        }}
                        onSave={() => {
                          if (formRef.current?.checkValidity()) {
                            if (selectedRow?.toString() && isModifying)
                              return editPosition(positions[selectedRow!]?.id);
                            else addNewPosition();
                          }
                        }}
                      />
                    </form>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Corsia: </span>
                      {positions[selectedRow]?.code.split("-")[0]}
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Campata: </span>
                      {positions[selectedRow]?.code.split("-")[1]}
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Posto: </span>
                      {positions[selectedRow]?.code.split("-")[2]}
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Contiene: </span>
                      <span>
                        {positions[selectedRow]?.pallet?.map((it, index) => (
                          <span
                            key={index}
                            onClick={() => handleNavigate(it.id, it.code)}
                            className="cursor-pointer text-blue-500 hover:underline"
                          >
                            {it.code}
                            {index < positions[selectedRow].pallet.length - 1
                              ? " * "
                              : ""}
                          </span>
                        ))}
                      </span>
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Note: </span>
                      {positions[selectedRow]?.note}
                    </div>
                    <div className="flex flex-row justify-center border-b-2 border-gray-400 pt-2">
                      <span className="font-bold">TIPO</span>
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Tipo: </span>
                      {positions[selectedRow]?.type}
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">Cliente Preferenziale: </span>
                      {positions[selectedRow]?.prefferedClient}
                    </div>
                    <div className="flex flex-row justify-between">
                      <span className="font-bold">MQE: </span>
                      {positions[selectedRow]?.mqEffective}
                    </div>
                    {positions[selectedRow]?.type === "Area organizzata" ? (
                      <>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">APS:</span>
                          {positions[selectedRow]?.leftNeighbour}
                        </div>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">APD:</span>
                          {positions[selectedRow]?.rightNeighbour}
                        </div>
                      </>
                    ) : (
                      ""
                    )}
                    {positions[selectedRow]?.type !==
                    "Area Libera a forfait" ? (
                      ""
                    ) : (
                      <>
                        <div className="flex flex-row justify-center border-b-2 border-gray-400 pt-4">
                          <span className="font-bold">FATTURAZIONE</span>
                        </div>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">MQF: </span>
                          {positions[selectedRow]?.mqBillable}
                        </div>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">
                            Cliente da Fatturare:
                          </span>
                          {positions[selectedRow]?.clientToInvoice}
                        </div>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">CDC: </span>
                          {positions[selectedRow]?.cdc}
                        </div>
                        <div className="flex flex-row justify-between">
                          <span className="font-bold">Costo Mensile : </span>
                          {positions[selectedRow]?.monthlyCost}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MagazineDetails;
