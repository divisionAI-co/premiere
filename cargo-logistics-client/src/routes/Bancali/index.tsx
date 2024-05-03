import { createRef, useContext, useEffect, useMemo, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import NewBancale from "./NewBancale";
import { useNavigate } from "react-router-dom";
import QuickActions from "../../components/QuickActions";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import Barcode from "react-jsbarcode";
import BarcodeImage from "../../assets/Barcode ON.svg";
import { addTuttiOption, formatDate } from "../../helpers";
import TryAgain from "../../components/core/TryAgain";
import BancaliShimmering from "./BancaliShimmering";
import { enqueueSnackbar } from "notistack";
import EditBancale from "./EditBancale";
import FilesViewer from "../../components/core/FilesViewer";
import { BancaliTable } from "../../components/BancaliTable";
import CheckBox from "../../components/core/Checkbox";

const Bancali = () => {
  const navigate = useNavigate();

  const { tabs } = useContext(Context);

  const [selectedRadioInput, setSelectedRadioInput] = useState({
    value: "all",
    label: "Tutti",
  });

  const [selectedRow, setSelectedRow] = useState<number>(-1);
  const [isFlaggedClicked, setIsFlaggedClicked] = useState<boolean>(false);
  const [showAddNew, setShowAddNew] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showBarCode, setShowBarCode] = useState(false);
  const bancaleBarcodeRef = createRef();
  const [shouldPrint, setShouldPrint] = useState(false);
  useEffect(() => {
    if (!bancaleBarcodeRef.current || !shouldPrint) return;
    if (!bancaleBarcodeRef.current) return;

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
      }
    );
  }),
    [bancaleBarcodeRef.current];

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
  }),[showBarCode];
  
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
          return item;
        }
      );
      return dt.filter(
        (item: { name: string; label: string; clientCompanyId: string }) =>
          !item.clientCompanyId
      );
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
        const magazineId =
          selectedRadioInput.id === "all" ? "" : selectedRadioInput.id;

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
                    content: `data:image/png;base64,${it.content}`,
                  };
                }) || [],
            };
          });
        return mappedResponse;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
            " | Trying to get pallets by magazine",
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
        (error?.response?.data || error?.message || "Something went wrong") +
          ` | Trying to flag object`,
        {
          variant: "error",
        }
      );
    }
  };

  const getFlagedBancals = useMemo(() => {
    return pallets?.filter((item) => item.flag) ?? [];
  }, [pallets]);

  const getUnflagedBancals = useMemo(() => {
    return pallets?.filter((item) => !item.flag) ?? [];
  }, [pallets]);

  // const getSelectedObjectData = useMemo(() => {
  //   if (isFlaggedClicked) {
  //     return getFlagedBancals?.filter((item) => item.id === selectedRow);
  //   }

  //   return getUnflagedBancals?.filter((item) => item.id === selectedRow);
  // }, [])

  const getObjectArray = useMemo(() => {
    if (isFlaggedClicked) {
      return getFlagedBancals;
    } else {
      return getUnflagedBancals;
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
          navigate(`${getObjectArray[selectedRow].id}`);
      },
    },
    {
      label: "Modifica selezionato",
      onClick: () => {
        setShowEdit(true);
        setShowAddNew(false);
      },
    },
    {
      label: "Elimina selezionato",
      onClick: () => {
        deletePallet();
      },
    },
    {
      label: "Sposta Flaggati",
      onClick: () => {},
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
          (error?.response?.data || error?.message || "Something went wrong") +
            ` | Trying to add delete pallet}`,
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
      <QuickActions
        actions={
          tabs &&
          Array.isArray(tabs) &&
          // @ts-expect-error-err
          tabs?.find((item) => item.tabName === Tabs.PALLETS)?.canEdit
            ? actions
            : undefined
        }
      />

      {/* Title */}
      <h1 className="flex page-title text-2xl my-8 ml-4">Bancali</h1>

      <div className="ml-xl">
        {/* Separate screen */}
        <div className="flex flex-row gap-3 justify-between">
          {/* Left side */}
          <div className="basis-2/3">
            {/* MAGAZZINI PREMIERE */}
            <div className="w-full justify-start">
              <h3 className="flex text-lg page-subtitle mb-4">
                MAGAZZINI PREMIERE
              </h3>
              <div className="flex flex-row">
                {magazines &&
                  Array.isArray(magazines) &&
                  addTuttiOption(magazines)?.map((magazine, index) => {
                    return (
                      <div key={magazine?.id ?? index} className="basis-1/3">
                        <CheckBox
                          isChecked={selectedRadioInput?.id == magazine?.id}
                          label={magazine?.label}
                          onClick={() => {
                            setSelectedRadioInput({
                              id: magazine.id,
                              label: !(selectedRadioInput?.id === magazine?.id),
                            });
                          }}
                        />
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Table */}
            <div className="mt-10">
              <BancaliTable
                pallets={getFlagedBancals}
                showSelection={isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(true);
                }}
                selectedRow={selectedRow}
                onFlagClick={(id, flag) => storePalletFlag(id, flag)}
              />
            </div>
            <div className="mt-10">
              <BancaliTable
                pallets={getUnflagedBancals}
                showSelection={!isFlaggedClicked && selectedRow >= 0}
                onRowClick={(index) => {
                  setSelectedRow(index);
                  setShowBarCode(false);
                  setShowEdit(false);
                  setIsFlaggedClicked(false);
                }}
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
                  <div className="flex flex-row gap-2">
                  {showBarCode ? (
                    <>
                      <div ref={bancaleBarcodeRef}>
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
                    <div className="flex flex-row gap-2">
                      {pallets[selectedRow]?.code}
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
                      <div ref={bancaleBarcodeRef} style={{position:'absolute', top:'-500px'}}>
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
                    <div className="basis-1/2 text-bold">Data:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.date}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Maggazzino:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.warehouseName}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Corsia:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.aisle}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Campata:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.position}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Posto:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.post}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Dimensione:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.dimension == 2
                        ? "Standard"
                        : "Fuori Misura"}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Mq:</div>
                    <div className="basis-1/2">
                      {getObjectArray[selectedRow]?.dimension}
                    </div>
                  </div>
                  {getObjectArray[selectedRow]?.note && (
                    <div className="flex flex-row text-start">
                      <div className="basis-1/2 text-bold">Nota:</div>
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
