import { useLocation, useParams } from "react-router-dom";
import Input from "../../components/core/Input";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import useMagazineDetails from "./useMagazineDetails";
import { createRef, useContext, useMemo } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import { enqueueSnackbar } from "notistack";
import MagazineDetailsShimmering from "./MagazineDetailsShimmering";
import TryAgain from "../../components/core/TryAgain";
import FilesInput from "../../components/core/FilesInput";
import FilesViewer from "../../components/core/FilesViewer";
import FlagSmall from "../../assets/FlagSmall.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";

const MagazineDetails = () => {
  const params = useParams();

  const { magazziniId } = params;

  const { tabs } = useContext(Context);

  const {
    // QuickActions
    actions,
    // Data
    positions,
    columns,

    selectedRow,
    setSelectedRow,

    showInputs,
    setShowInputs,
    isModifying,

    formFields,
    editFields,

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

    handleFileChanges,
  } = useMagazineDetails(enqueueSnackbar, magazziniId);

  const location = useLocation();
  const formRef = createRef<HTMLFormElement>();
  const queryParams = new URLSearchParams(location.search);
  const magazineName = queryParams.get("magazineName");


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
                    {columns?.map((item) => {
                      return (
                        <th className="pr-3 py-2 text-left text-xs font-bold tracking-wider">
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
                              // setShowEdit(false);
                            }}
                          >
                            {columns.map((it, ind) => {
                              return (
                                <td
                                  className="py-2 text-left text-xs"
                                  key={`row_${ind}_cell`}
                                >
                                  {it.key === "isFlagged" ? (
                                    <img
                                      src={FlagSmall}
                                      alt=""
                                      crossOrigin=''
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
                                  ) : it.key === "entryDate" ? (
                                    <>{row[it.key]}</>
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
                      files={positions[selectedRow].images}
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
                    <form action="#" ref={formRef} onSubmit={event => event.preventDefault() }>
                      {/* Input types */}
                      {Object.keys(editFields).map((key, ind) => {
                        return (
                          <Input
                            key={`${key}_formFields_1`}
                            inputName={key}
                            type="text"
                            label={key.toUpperCase()}
                            value={formFields[key]}
                            onChange={handleEditInputChange}
                            pattern={
                              ind == 3
                                ? ".*"
                                : ind == 0
                                ? "^[A-Za-z0-9]{0,2}$"
                                : "^[A-Za-z0-9]{0,3}$"
                            }
                          />
                        );
                      })}
                      <SaveCancelButtons
                        onCancel={() => {
                          setShowInputs(false);
                        }}
                        onSave={() => {
                          if(formRef.current?.checkValidity()){
                            if (selectedRow?.toString() && isModifying) return editPosition(positions[selectedRow!]?.id);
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
                      <span className="font-bold">Nota: </span>Nota: 
                      {positions[selectedRow]?.note}
                    </div>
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
