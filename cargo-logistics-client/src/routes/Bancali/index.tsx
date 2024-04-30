import { useContext, useState } from "react";
import FlagSmall from "../../assets/FlagSmall.png";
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

const Bancali = () => {
  const navigate = useNavigate();

  const { tabs } = useContext(Context);

  const [selectedRadioInput, setSelectedRadioInput] = useState({
    id: "all",
    label: "Tutti",
  });

  const [selectedRow, setSelectedRow] = useState<number>();
  const [showAddNew, setShowAddNew] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showBarCode, setShowBarCode] = useState(false);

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

  const columns = [
    {
      label: "F",
      key: "isFlagged",
    },
    {
      label: "Im",
      key: "image",
    },
    {
      label: "N",
      key: "note",
    },
    {
      label: "Codice",
      key: "code",
    },
    {
      label: "Data",
      key: "date",
    },
    {
      label: "Magazzino",
      key: "magazine",
    },
    {
      label: "Posizione",
      key: "position",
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

        const mappedResponse = res?.data?.data?.map((item) => {
          return {
            date: formatDate(item?.createdAt),
            aisle: item?.coordinates.split("-")[0],
            position: item?.coordinates.split("-")[1],
            post: item?.coordinates.split("-")[2],
            dimension: item?.dimension,
            code: item?.code,
            id: item?.id,
            warehouseName: item.warehouseDetails?.name,
            warehouseId: item.warehouseDetails?.id,
            note: item?.note,
            isOccupiedBySingleObject: item?.isOccupiedBySingleObject,
            storageObjectType: item?.storageObjectType,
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
      <h1 className="w-fit text-2xl my-8 ml-4">Bancali</h1>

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
                            {columns?.map((it, ind) => {
                              return (
                                <td key={`row_${ind}_cell`}>
                                  {it.key === "isFlagged" ? (
                                    <img
                                      src={FlagSmall}
                                      alt=""
                                      className="width-6 h-6 border"
                                    />
                                  ) : it.key === "image" ? (
                                    <img
                                      src={row[it.key]}
                                      alt=""
                                      className="width-6 h-6 border"
                                    />
                                  ) : (
                                    row[it.key]
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                          {showEdit && selectedRow === index && (
                            <td colSpan={columns.length}>
                              <EditComponent
                                magazines={removeTuttiOption(magazines)}
                                onCancel={() => {
                                  setShowEdit(false);
                                }}
                                onEdit={() => {
                                  setShowEdit(false);
                                  refetchPallets();
                                }}
                                prefilledMagazine={magazines[index]}
                                prefilledPosition={row.code}
                                palletId={row.id}
                              />
                            </td>
                          )}
                        </>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Side */}
          <div>
            {showAddNew && (
              <NewBancale magazines={magazines} onSave={refetchPallets} />
            )}
            {!showAddNew && selectedRow?.toString() && pallets[selectedRow] && (
              <div className="w-full flex flex-col justify-end">
                {showBarCode ? (
                  <Barcode
                    className="flex w-full justify-center"
                    value={pallets[selectedRow].code}
                    options={{ format: "code128" }}
                    // @ts-expect-error-err
                    renderer="svg"
                  />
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
                    {magazine?.label}
                  </div>
                );
              })}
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
                          {columns?.map((it, ind) => {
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
                                    src={row[it.key]}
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
                      </>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side */}
        <div>
          {showAddNew && !showEdit &&(
            <NewBancale 
              magazines={magazines}  
              onSave={()=>{refetchPallets(); setShowEdit(false); setShowAddNew(false);}}
              onCancel={() =>{ setShowEdit(false); setShowAddNew(false);}}
            />
          )}
          {!showAddNew && !showEdit && selectedRow?.toString() && pallets[selectedRow] && (
            <div className="w-full flex flex-col justify-end">
              {showBarCode ? (
                <Barcode
                  className="flex w-full justify-center"
                  value={pallets[selectedRow].code}
                  options={{ format: "code128" }}
                  // @ts-expect-error-err
                  renderer="svg"
                />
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

              <div>Data: {pallets[selectedRow]?.date}</div>
              <div>Maggazzino: {pallets[selectedRow]?.warehouseName}</div>
              <div>Corsia: {pallets[selectedRow]?.aisle}</div>
              <div>Campata: {pallets[selectedRow]?.position}</div>
              <div>Posto: {pallets[selectedRow]?.post}</div>
              <div>Dimensione: {pallets[selectedRow]?.dimension == 2 ? "Standard" : "Fuori Misura"}</div>
              <div>Mq: {pallets[selectedRow]?.dimension}</div>
            </div>
          )}
          {showEdit && selectedRow?.toString() && (
            <EditBancale
              magazines={magazines}
              pallet={pallets[selectedRow]}
              onSave={()=>{refetchPallets(); setShowEdit(false); setShowAddNew(false);}}
              onCancel={() =>{ setShowEdit(false); setShowAddNew(false);}}
            />
          )}
        </div>
      </div>
    </div>
  );
};


export default Bancali;
