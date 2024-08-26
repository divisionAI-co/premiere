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
import useBancali from "./useBancali";
import Pagination from "../../components/core/Pagination";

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
    pallets,
    flaggedPallets,
    // Pagination
    totalPages,
    pageNumber,
    articlesPerPage,
    setPageNumber,
    setArticlesPerPage,

    // Loading
    isLoadingPallets,
    isLoadingFlaggedPallets,
    // Error
    errorPallets,
    errorFlaggedPallets,
    // Refetch
    refetchPallets,
    refetchFlaggedPallets,
  } = useBancali(selectedRadioInput);

  const {
    data: clients,
    isLoading,
    isFetching,
    error: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const res = await axios.get(
        `${process.env.REACT_URI}/api/clientCompanies`
      );
      return res.data.data;
    },
  });

  const storePalletFlag = async (id: string, flag: boolean) => {
    try {
      await axios.patch(`${process.env.REACT_URI}/api/pallets/${id}`, { flag });
      refetchPallets();
      refetchFlaggedPallets();
    } catch (error) {
      enqueueSnackbar(
        // @ts-expect-error-error
        (error?.response?.data ||
          error?.message ||
          "Qualcosa è andato storto") + ` | Tentativo di flaggato l'oggetto`,
        {
          variant: "error",
        }
      );
    }
  };

  const getObjectArray = useMemo(() => {
    if (isFlaggedClicked) {
      return flaggedPallets;
    } else {
      return pallets;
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
              bancaliCode: getObjectArray[selectedRow].code ?? "",
            },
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
          text: `Sicuro di voler cancellare la bancale ${pallets[selectedRow].code}?`,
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

  const { data: departments, refetch: refetchDepartments } = useQuery({
    queryKey: ["departments", getObjectArray?.[selectedRow]?.clientId],
    queryFn: async () => {
      const clientId =
        clients?.find((el) => el.id === getObjectArray?.[selectedRow]?.clientId)
          ?.id || "";

      try {
        const res = await axios.get(
          `${process.env.REACT_URI}/api/departments`,
          {
            params: {
              clientCompanyId: clientId,
            },
          }
        );

        return res.data.data;
      } catch (error) {
        enqueueSnackbar(
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + " | Trying to fetch departments",
          {
            variant: "error",
          }
        );
      }
    },
    enabled: !!getObjectArray?.[selectedRow]?.clientId,
  });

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
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") +
            ` | Tentativo di eliminare il bancalo}`,
          {
            variant: "error",
          }
        );
      } finally {
        refetchPallets();
        refetchFlaggedPallets();
        setSelectedRow(undefined);
      }
    },
  });

  const { mutate: moveFlaggedPallets } = useMutation({
    mutationKey: ["movepallets"],
    mutationFn: async () => {
      try {
        if (flaggedPallets.length <= 0) return;
        const res = await axios.post(
          `${process.env.REACT_URI}/api/changeLocation`,
          {
            pallets: flaggedPallets.map((it: { id: string }) => it.id),
            magazineId: selectedMagazineToMove.value,
            type: "MOVE_FLAGGED_PALLETS",
          }
        );

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data ||
            error?.message ||
            "Qualcosa è andato storto") + ` | Tentare di spostare il bancalo}`,
          {
            variant: "error",
          }
        );
      } finally {
        refetchPallets();
        refetchFlaggedPallets();
        setShowMovePallets(false);
      }
    },
  });

  const actionsToShow = useMemo(() => {
    if (!tabs || !Array.isArray(tabs)) {
      return undefined;
    }
    // @ts-expect-error-err
    return tabs && tabs?.find((item) => item.tabName === Tabs.PALLETS)?.canEdit
      ? selectedRow?.toString()
        ? actions
        : actions.filter((it) => !it.isDependentOnRowSelect)
      : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRow, tabs, actions]);

  if (errorMagazines) {
    return (
      <div className="w-full my-8 flex items-center justify-center">
        <TryAgain
          retryFn={() => {
            refetchMagazines();
            refetchFlaggedPallets();
          }}
        />
      </div>
    );
  }

  if (errorPallets || errorFlaggedPallets) {
    return (
      <div className="w-full my-8 flex items-center justify-center">
        <TryAgain retryFn={refetchPallets} />
      </div>
    );
  }

  if (isLoadingMagazines || isLoadingPallets || isLoadingFlaggedPallets) {
    return <BancaliShimmering />;
  }

  return (
    <div>
      {/* Actions */}
      {tabs?.find((item) => item.tabName === Tabs.PALLETS)?.canEdit && (
        <QuickActions actions={actionsToShow} />
      )}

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
                pallets={flaggedPallets}
                showSelection={isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(true);
                }}
                selectedRow={selectedRow}
                emptyText={
                  pallets?.length < 1
                    ? ""
                    : "Non sono presenti pallet flaggati in questa magazzini."
                }
                onFlagClick={(id, flag) => storePalletFlag(id, flag)}
              />
              {showMovePallets && flaggedPallets.length > 0 && (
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
                pallets={pallets}
                showSelection={!isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(false);
                }}
                emptyText={
                  flaggedPallets?.length > 0
                    ? ""
                    : "Non sono presenti pallet in questa magazzini."
                }
                selectedRow={selectedRow}
                onFlagClick={(id, flag) => storePalletFlag(id, flag)}
              />
            </div>
            <div className="mt-12">
              {/* Pagination */}
              <Pagination
                totalPages={totalPages}
                pageNumber={pageNumber}
                articlesPerPage={articlesPerPage}
                setPageNumber={setPageNumber}
                setArticlesPerPage={setArticlesPerPage}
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
                    <h2>
                      {isFlaggedClicked
                        ? flaggedPallets?.filter((item) => item.flag)[
                            selectedRow
                          ]?.code
                        : pallets?.filter((item) => !item.flag)[selectedRow]
                            ?.code}
                    </h2>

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
                    <div className="basis-1/2 font-bold">Cliente:</div>
                    <div className="basis-1/2">
                      {/* {clients?.find((client) => client.id === getObjectArray[selectedRow]?.clientId)?.name || "Client not found"} */}
                      {isLoading || isFetching
                        ? "Loading client..."
                        : clients?.find(
                            (client) =>
                              client.id ===
                              getObjectArray[selectedRow]?.clientId
                          )?.name || "N/A"}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">Dipartimento:</div>
                    <div className="basis-1/2">
                      {departments?.find(
                        (department) =>
                          department.id ===
                          getObjectArray[selectedRow]?.departmentId
                      )?.name || "N/A"}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">CDC:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.cdc}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">MQ EFFETTIVA:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.mqEffective}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 font-bold">MQ FATTURABILE:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.mqBillable}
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
