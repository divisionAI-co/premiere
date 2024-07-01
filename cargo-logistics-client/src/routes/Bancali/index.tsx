import { createRef, useContext, useEffect, useMemo, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import NewBancale from "./NewBancale";
import { useNavigate } from "react-router-dom";
import QuickActions from "../../components/QuickActions";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import Barcode from "react-jsbarcode";
import BarcodeImage from "../../assets/Barcode.png";
import { addTuttiOption, formatDate, removeTuttiOption } from "../../helpers";
import TryAgain from "../../components/core/TryAgain";
import BancaliShimmering from "./BancaliShimmering";
import { enqueueSnackbar } from "notistack";
import EditBancale from "./EditBancale";
import FilesViewer from "../../components/core/FilesViewer";
import { BancaliTable } from "../../components/BancaliTable";
import Select from "../../components/core/Select";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import CheckboxOptions from "../../components/core/CheckBoxOptions";

const Bancali = () => {
  const navigate = useNavigate();

  const { tabs, setShowConfirmationModal } = useContext(Context);

  const [selectedRadioInput, setSelectedRadioInput] = useState([
    {
      value: "all",
      label: "Tutti",
    },
  ]);

  const [selectedRow, setSelectedRow] = useState<number>(undefined);
  const [isFlaggedClicked, setIsFlaggedClicked] = useState<boolean>(false);
  const [showAddNew, setShowAddNew] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showBarCode, setShowBarCode] = useState(false);
  const bancaleBarcodeRef = createRef();
  const [shouldPrint, setShouldPrint] = useState(false);
  const [showMovePallets, setShowMovePallets] = useState(false);
  const [selectedMagazineToMove, setSelectedMagazineToMove] = useState({
    label: "",
    value: "",
  });

  useEffect(() => {
    if (!bancaleBarcodeRef.current || !shouldPrint) return;

    html2canvas(bancaleBarcodeRef.current as HTMLElement, { scale: 2 }).then(
      (a) => {
        const imgData = a.toDataURL("image/png");
        const pdf = new jsPDF({
          unit: "mm",
          orientation: "landscape",
          format: [100, 150], // Set custom PDF size (width, height)
        });
        pdf.addImage(imgData, "PNG", 30, 25, 90, 45);
        pdf.save("bancale-barcode.pdf");
        setShouldPrint(false);
        setShowBarCode(false);
      }
    );
  }),
    [showBarCode];

  const {
    data: magazines,
    error: errorMagazines,
    isFetching: isLoadingMagazines,
    refetch: refetchMagazines,
  } = useQuery({
    queryKey: ["magazines"],
    queryFn: async () => {
      const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`);
      const dt = res.data.data.map(
        (item: { name: string; label: string; clientCompanyId: string }) => {
          item.label = item.name;
          item.value = item.id;
          return item;
        }
      );
      const filteredMagazines = dt.filter(
        (item: { name: string; label: string; clientCompanyId: string }) =>
          !item.clientCompanyId
      );
      setSelectedRadioInput(addTuttiOption(filteredMagazines));
      return filteredMagazines;
    },
  });

  const {
    data: pallets,
    error: errorPallets,
    isFetching: isLoadingPallets,
    refetch: refetchPallets,
  } = useQuery({
    queryKey: ["pallets", selectedRadioInput],
    queryFn: async () => {
      try {
        const magazineId = removeTuttiOption(selectedRadioInput).map(
          (it) => it.value
        );

        const res = await axios.get(`${process.env.REACT_URI}/api/pallets`, {
          params: {
            warehouseId: magazineId,
          },
        });

        const mappedResponse =
          Array.isArray(res?.data?.data) &&
          res?.data?.data?.map((item) => {
            return {
              date: formatDate(item?.createdAt),
              aisle: item?.coordinates.split("-")[0],
              position: item?.coordinates.split("-")[1],
              post: item?.coordinates.split("-")[2],
              dimension: item?.dimension,
              code: item?.code,
              id: item?.id,
              magazine: item?.warehouseDetails?.name,
              warehouseName: item.warehouseDetails?.name,
              warehouseId: item.warehouseDetails?.id,
              note: item?.note,
              isOccupiedBySingleObject: item?.isOccupiedBySingleObject,
              storageObjectType: item?.storageObjectType,
              flag: item?.flag,
              images:
                item.file?.map((it) => {
                  return {
                    ...it,
                    content: it.path ? `${process.env.REACT_URI}/uploads/${it.path}` : null,
                  };
                }) || [],
            };
          });
        return mappedResponse;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            " | Tentare di ottenere pallet di magazine",
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  const storePalletFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(`${process.env.REACT_URI}/api/pallets/${id}`, { flag });
      refetchPallets();
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data || error?.message || "Qualcosa è andato storto") +
          ` | Tentativo di flaggato l'oggetto`,
        {
          variant: "error",
        }
      );
    }
  };

  const getFlaggedBancals = useMemo(() => {
    if (!pallets?.length) return [];
  
    return pallets?.filter((item) => item.flag) ?? [];
  }, [pallets]);

  const getUnflaggedBancals = useMemo(() => {
    if (!pallets || !pallets?.length) return [];

    return pallets?.filter((item) => !item.flag) ?? [];
  }, [pallets]);

  const getObjectArray = useMemo(() => {
    if (isFlaggedClicked) {
      return getFlaggedBancals;
    } else {
      return getUnflaggedBancals;
    }
  }, [isFlaggedClicked, pallets]);

  const actions = [
    {
      label: "Nuovo",
      onClick: () => {
        setShowAddNew(true);
        setShowEdit(false);
      },
    },
    {
      label: "Visualizza selezionato",
      onClick: () => {
        selectedRow?.toString() &&
          navigate(`${getObjectArray[selectedRow].id}`, {
            state: {
              bancaliCode: getObjectArray[selectedRow].code ?? ''
            }
          });
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Modifica selezionato",
      onClick: () => {
        setShowEdit((prev) => !prev);
        setShowAddNew(false);
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Elimina selezionato",
      onClick: () => {
        setShowConfirmationModal?.({
          status: true,
          type: "warning",
          text: `Sicuro di voler cancellare la bancale ${
            pallets[selectedRow].code
          }?`,
          onContinue: () => {
            deletePallet();
          },
          onCancel: () => {},
          });
      },
      isDependentOnRowSelect: true,
    },
    {
      label: "Sposta Flaggati",
      onClick: () => {
        setShowMovePallets((prev) => !prev);
      },
    },
  ];

  const { mutate: deletePallet } = useMutation({
    mutationKey: ["pallets"],
    mutationFn: async () => {
      try {
        if (selectedRow === undefined) return;
        const res = await axios.delete(
          `${process.env.REACT_URI}/api/pallets/${getObjectArray[selectedRow].id}`
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            ` | Tentativo di eliminare il bancalo}`,
          {
            variant: "error",
          }
        );
      } finally {
        refetchPallets();
        setSelectedRow(undefined);
      }
    },
  });

  const { mutate: moveFlaggedPallets } = useMutation({
    mutationKey: ["movepallets"],
    mutationFn: async () => {
      try {
        if (getFlaggedBancals.length <= 0) return;
        const res = await axios.post(
          `${process.env.REACT_URI}/api/changeLocation`,
          {
            pallets: getFlaggedBancals.map((it: { id: string }) => it.id),
            magazineId: selectedMagazineToMove.value,
            type: "MOVE_FLAGGED_PALLETS",
          }
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Qualcosa è andato storto") +
            ` | Tentare di spostare il bancalo}`,
          {
            variant: "error",
          }
        );
      } finally {
        refetchPallets();
        setShowMovePallets(false);
      }
    },
  });

  const actionsToShow = useMemo(() => {
    if (!tabs || !Array.isArray(tabs)) {
      return undefined;
    }
    // @ts-expect-error-err
    return tabs?.find((item) => item.tabName === Tabs.PALLETS)?.canEdit
      ? selectedRow?.toString()
        ? actions
        : actions.filter((it) => !it.isDependentOnRowSelect)
      : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRow, tabs, actions]);

  if (errorMagazines) {
    return (
      <div className="w-full my-8 flex items-center justify-center">
        <TryAgain retryFn={refetchMagazines} />
      </div>
    );
  }

  if (errorPallets) {
    return (
      <div className="w-full my-8 flex items-center justify-center">
        <TryAgain retryFn={refetchPallets} />
      </div>
    );
  }

  if (isLoadingMagazines || isLoadingPallets) {
    return <BancaliShimmering />;
  }
  return (
    <div>
      {/* Actions */}
      <QuickActions actions={actionsToShow} />

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">Bancali</h1>
        {/* Separate screen */}
        <div className="flex flex-row gap-3 justify-between">
          {/* Left side */}
          <div className="basis-2/3">
            {/* MAGAZZINI PREMIERE */}
            <div className="w-full justify-start">
              <h3 className="border-b-2 border-gray text-lg mb-4 flex flex-row  h-[35px]">
                MAGAZZINI PREMIERE
              </h3>
              <div className="flex flex-row">
                <CheckboxOptions
                  isRow
                  label=""
                  options={addTuttiOption(magazines)}
                  selectedValues={selectedRadioInput}
                  type={"CHECKBOX"}
                  onBoxCheck={(values) => {
                    setSelectedRadioInput(values);
                    setShowMovePallets(false);
                  }}
                />
              </div>
            </div>

            {/* Table */}
            <div>
              <BancaliTable
                pallets={getFlaggedBancals}
                showSelection={isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(true);
                }}
                selectedRow={selectedRow}
                emptyText={getUnflaggedBancals?.length < 1? '': "Non sono presenti pallet flaggati in questa magazzini."}
                onFlagClick={(id, flag) => storePalletFlag(id, flag)}
              />
              {showMovePallets && getFlaggedBancals.length > 0 && (
                <div>
                  <Select
                    name="Magazine"
                    label="Magazine"
                    options={magazines.map(
                      (it: { name: string; label: string; id: string }) => ({
                        label: it?.name || it?.label,
                        value: it?.id,
                      })
                    )}
                    selectedOption={selectedMagazineToMove}
                    onOptionSelect={(e) => {
                      setSelectedMagazineToMove(e.target.value);
                    }}
                  />
                  <SaveCancelButtons
                    onCancel={() => setShowMovePallets(false)}
                    onSave={moveFlaggedPallets}
                  />
                </div>
              )}
            </div>
            <div>
              <BancaliTable
                pallets={getUnflaggedBancals}
                showSelection={!isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(false);
                }}
                emptyText={getFlaggedBancals?.length > 0? '': 'Non sono presenti pallet in questa magazzini.'}
                selectedRow={selectedRow}
                onFlagClick={(id, flag) => storePalletFlag(id, flag)}
              />
            </div>
          </div>

          {/* Right Side */}
          <div className="basis-1/3">
            {showAddNew && !showEdit && (
              <NewBancale
                magazines={magazines}
                onSave={() => {
                  refetchPallets();
                  setShowEdit(false);
                  setShowAddNew(false);
                }}
                onCancel={() => {
                  setShowEdit(false);
                  setShowAddNew(false);
                }}
              />
            )}
            {!showAddNew &&
              !showEdit &&
              selectedRow?.toString() &&
              pallets[selectedRow] && (
              <div className="flex flex-col justify-end">
                <div className="border-b-2 border-gray mb-4 flex flex-row justify-center items-center h-[35px]">
                  <h2>{
                    isFlaggedClicked ? 
                    pallets?.filter((item) => item.flag)[selectedRow]?.code
                    :pallets?.filter((item) => !item.flag)[selectedRow]?.code
                  }</h2>

                  {/* <div className="flex flex-row gap-2">
                    {pallets[selectedRow]?.code} */}
                    <img
                      src={BarcodeImage}
                      alt="barcode-icon"
                      className="h-[33px] cursor-pointer"
                      onClick={() => {
                        setShowBarCode(true);
                        setShouldPrint(true);
                      }}
                    />
                  </div>
                  {showBarCode ? (
                    <>
                      <div
                        ref={bancaleBarcodeRef}
                        style={{ position: "absolute", top: "-500px" }}
                      >
                        <Barcode
                          className="flex w-full justify-center"
                          value={getObjectArray[selectedRow].code}
                          options={{ format: "code128" }}
                          // @ts-expect-error-err
                          renderer="svg"
                        />
                      </div>
                    </>
                  ) : (
                    <></>
                  )}
                  <FilesViewer files={getObjectArray[selectedRow]?.images} />
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Data:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.date}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Maggazzino:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.warehouseName}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Corsia:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.aisle}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Campata:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.position}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Posto:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.post}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Dimensione:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.dimension == 2
                        ? "Standard"
                        : "Fuori Misura"}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Mq:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.dimension}
                    </div>
                  </div>
                  {getObjectArray[selectedRow]?.note && (
                    <div className="flex flex-row text-start">
                      <div className="basis-1/2 font-bold">Nota:</div>
                      <div className="basis-1/2">
                        {getObjectArray[selectedRow]?.note}
                      </div>
                    </div>
                  )}
                </div>
              )}
            {showEdit && selectedRow?.toString() && (
              <EditBancale
                magazines={magazines}
                pallet={getObjectArray[selectedRow]}
                onSave={() => {
                  refetchPallets();
                  setShowEdit(false);
                  setShowAddNew(false);
                }}
                onCancel={() => {
                  setShowEdit(false);
                  setShowAddNew(false);
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Bancali;
