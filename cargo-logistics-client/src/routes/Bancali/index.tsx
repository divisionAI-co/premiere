import { createRef, useContext, useEffect, useState } from "react";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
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
import { bancaliColumns } from "../Objects/constants";
import noteImg from "../../assets/noteIcon.png";
import FilesViewer from "../../components/core/FilesViewer";

const Bancali = () => {
  const navigate = useNavigate();

  const { tabs } = useContext(Context);

  const [selectedRadioInput, setSelectedRadioInput] = useState({
    value: "all",
    label: "Tutti",
  });

  const [selectedRow, setSelectedRow] = useState<number>();
  const [showAddNew, setShowAddNew] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showBarCode, setShowBarCode] = useState(false);
  const bancaleBarcodeRef = createRef();

  useEffect(() => {
    if(!bancaleBarcodeRef.current) return;

    html2canvas( bancaleBarcodeRef.current as HTMLElement, { scale: 2 })
    .then((a) => {
      const imgData = a.toDataURL('image/png');
      const pdf = new jsPDF({
        unit: "mm",
        orientation: "landscape",
        format: [100, 150], // Set custom PDF size (width, height)
      });  
      pdf.addImage(imgData, 'PNG', 30, 25, 90, 45);
      pdf.save("bancale-barcode.pdf");
    })
  }), [bancaleBarcodeRef.current];

  const actions = [
    {
      label: "Nuovo",
      onClick: () => {
        setShowAddNew(true);
      },
    },
    {
      label: "Visualizza selezionato",
      onClick: () => {
        selectedRow?.toString() && navigate(`${pallets[selectedRow].id}`);
      },
    },
    {
      label: "Modifica selezionato",
      onClick: () => setShowEdit(true),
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

  const { mutate: deletePallet } = useMutation({
    mutationKey: ["pallets"],
    mutationFn: async () => {
      try {
        if (selectedRow === undefined) return;
        const res = await axios.delete(
          `${process.env.REACT_URI}/api/pallets/${pallets[selectedRow].id}`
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
              <h3 className="w-fit my-4">MAGAZZINI PREMIERE</h3>
              {magazines &&
                Array.isArray(magazines) &&
                addTuttiOption(magazines)?.map((magazine, index) => {
                  return (
                    <div
                      key={magazine?.id ?? index}
                      className="flex flex-row gap-2"
                    >
                      <input
                        type="radio"
                        checked={selectedRadioInput?.id == magazine?.id}
                        onChange={(e) => {
                          setSelectedRadioInput({
                            id: magazine.id,
                            label: e.target.value,
                          });
                        }}
                      />
                      {magazine?.label}
                    </div>
                  );
                })}
            </div>

            {/* Table */}
            <div className="mt-10">
              <table className="min-w-full leading-normal">
                <thead className="border-b-2 border-gray">
                  <tr>
                    {bancaliColumns?.map((item) => {
                      return (
                        <th
                          key={`bancali_table_column_name${item.label}`}
                          className="pr-3 py-2 text-left text-xs font-bold tracking-wider"
                        >
                          {item?.label}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {pallets &&
                    Array.isArray(pallets) &&
                    pallets?.map((row, index) => {
                      return (
                        <>
                          <tr
                            key={index}
                            className={`mx-8 ${
                              selectedRow === index && "bg-gray-200"
                            }`}
                            onClick={() => {
                              setSelectedRow(index);
                              setShowBarCode(false);
                              setShowEdit(false);
                            }}
                          >
                            {bancaliColumns.map((it, ind) => {
                              return (
                                <td
                                  className="pr-2 text-left text-xs"
                                  key={`row_${ind}_cell`}
                                >
                                  {it.key === "isFlagged" ? (
                                    <img
                                      src={row.flag ? FlagSelected : FlagSmall}
                                      alt=""
                                      className="width-6 h-6"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        storePalletFlag(row.id, !row.flag);
                                      }}
                                    />
                                  ) : it.key === "image" ? (
                                    <img
                                      src={row[it.key]}
                                      alt=""
                                      className="width-6 h-6 border"
                                    />
                                  ) : it.key === "note" ? (
                                    row.note ? (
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
                                      <div></div>
                                    )
                                  ) : it.key === "entryDate" ? (
                                    <>{row[it.key]}</>
                                  ) : it.key === "position" ? (
                                    <div>
                                      {`${row?.aisle}-${row?.post}-${row?.position}`}
                                    </div>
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
                  {showBarCode ? (
                    <>
                    <div ref={bancaleBarcodeRef}>
                    <Barcode
                      className="flex w-full justify-center"
                      value={pallets[selectedRow].code}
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
                          setShowBarCode((prev) => !prev);
                        }}
                      />
                    </div>
                  )}
                  <FilesViewer files={pallets[selectedRow]?.images} />
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Data:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.date}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Maggazzino:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.warehouseName}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Corsia:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.aisle}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Campata:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.position}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Posto:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.post}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Dimensione:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.dimension == 2
                        ? "Standard"
                        : "Fuori Misura"}
                    </div>
                  </div>
                  <div className="flex flex-row text-start">
                    <div className="basis-1/2 text-bold">Mq:</div>
                    <div className="basis-1/2">
                      {pallets[selectedRow]?.dimension}
                    </div>
                  </div>
                  {pallets[selectedRow]?.note && (
                    <div className="flex flex-row text-start">
                      <div className="basis-1/2 text-bold">Nota:</div>
                      <div className="basis-1/2">
                        {pallets[selectedRow]?.note}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {showEdit && selectedRow?.toString() && (
              <EditBancale
                magazines={magazines}
                pallet={pallets[selectedRow]}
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
