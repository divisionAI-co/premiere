import { useContext, useState } from "react";
import FlagSmall from "../../assets/FlagSmall.png";
import NewBancale from "./NewBancale";
import Select from "../../components/core/Select";
import { useNavigate } from "react-router-dom";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import Barcode from "react-jsbarcode";
import BarcodeImage from "../../assets/Barcode ON.svg";
import { addTuttiOption, formatDate, removeTuttiOption } from "../../helpers";
import TryAgain from "../../components/core/TryAgain";
import BancaliShimmering from "./BancaliShimmering";
import Skeleton from "react-loading-skeleton";
import { enqueueSnackbar } from "notistack";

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

  type Bancal = {
    isFlagged: boolean;
    image: string;
    code: string;
    date: string;
    magazine: string;
    position: string;
    [key: string]: boolean | string; // Index signature
  };

  // const bancali: Bancal[] = [
  //   {
  //     id: "1",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "2",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "3",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "4",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "5",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "6",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  //   {
  //     id: "7",
  //     isFlagged: false,
  //     image:
  //       "https://www.bodema.it/media/catalog/product/cache/1/small_image/17f82f742ffe127f42dca9de82fb58b1/b/o/bodema-poltrona-ilary-01.jpg",
  //     code: "XXXXXXXXX",
  //     date: "20/20/2020",
  //     magazine: "Via Verdi",
  //     position: "XX-XXX-XXX",
  //     aisle: "x",
  //     mq: "x",
  //     post: "x",
  //     dimension: "Furi Misura",
  //   },
  // ];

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
            aisle: item?.code.split("-")[0],
            position: item?.code.split("-")[1],
            post: item?.code.split("-")[2],
            dimension: item?.dimension,
            code: item?.code,
            id: item?.id,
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
      <div className="ml-xl">
        {/* Title */}
        <h1 className="w-fit text-2xl my-4">Bancali</h1>

        {/* Separate screen */}
        <div className="flex flex-row justify-between">
          {/* Left side */}
          <div>
            {/* MAGAZZINI PREMIERE */}
            <div className="w-full justify-start">
              <h3 className="w-fit my-4">MAGAZZINI PREMIERE</h3>
              {magazines &&
                Array.isArray(magazines) &&
                addTuttiOption(magazines)?.map((magazine, index) => {
                  return (
                    <div key={magazine?.id ?? index} className="flex flex-row gap-2">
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
                  </div>
                )}

                <div>Data: {pallets[selectedRow]?.date}</div>
                <div>Maggazzino: {pallets[selectedRow]?.magazine}</div>
                <div>Corsia: {pallets[selectedRow]?.aisle}</div>
                <div>Campata: {pallets[selectedRow]?.position}</div>
                <div>Posto: {pallets[selectedRow]?.post}</div>
                <div>Dimensione: {pallets[selectedRow]?.dimension}</div>
                <div>Mq: {pallets[selectedRow]?.mq}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const EditComponent = ({
  palletId,
  magazines,
  prefilledMagazine,
  prefilledPosition,
  onCancel,
  onEdit,
}) => {
  const [selectedMagazine, setSelectedMagazine] = useState(prefilledMagazine);
  const [selectedPosition, setSelectedPosition] = useState(prefilledPosition);

  const {
    data: positions,
    error: errorPositions,
    isFetching: isLoadingPositions,
    refetch: refetchPositions,
  } = useQuery({
    queryKey: ["positions", selectedMagazine],
    queryFn: async () => {
      const res = await axios.get(`${process.env.REACT_URI}/api/locations`, {
        params: {
          warehouseId: selectedMagazine.id,
          available: true,
        },
      });

      const mappedResponse = res?.data?.data.map((el) => {
        return {
          label: el.coordinates,
          value: el.id,
        };
      });

      return mappedResponse;
    },
  });

  const { mutate: editPalletPosition } = useMutation({
    mutationKey: ["pallets"],
    mutationFn: async () => {
      try {
        if (!palletId) {
          enqueueSnackbar(
            "Something went wrong" + " | Trying to edit bancale",
            {
              variant: "error",
            }
          );
          return;
        }
        const res = await axios.patch(
          `${process.env.REACT_URI}/api/pallets/${palletId}`,
          {
            locationId: selectedPosition.value,
            warehouseId: selectedMagazine.id
          }
        );

        onEdit();

        return res;
      } catch (error) {
        enqueueSnackbar(
          // @ts-expect-error-error
          (error?.response?.data || error?.message || "Something went wrong") +
            " | Trying to edit pallet position",
          {
            variant: "error",
          }
        );
        return error;
      }
    },
  });

  if (errorPositions) {
    return <TryAgain retryFn={refetchPositions} />;
  }

  if (isLoadingPositions) {
    return (
      <Skeleton
        count={2}
        baseColor={"#e6edf0"}
        width={150}
        height={30}
        inline
        className="my-1"
      />
    );
  }

  return (
    <div className="w-full my-4">
      <div className="flex flex-row w-full justify-between">
        <div className="w-full">
          <Select
            name="magazine"
            label="MAGAZZINO"
            options={magazines && Array.isArray(magazines) ? magazines : []}
            selectedOption={{value: selectedMagazine?.name, label: selectedMagazine?.label}}
            onOptionSelect={(e) => {
              const newSelected = magazines?.filter((value) => value.name === e.target.value.value);
              setSelectedMagazine(newSelected[0]);
            }}
          />
        </div>

        <Select
          name="position"
          label="CAMPATA"
          options={positions}
          selectedOption={{value: selectedPosition?.value, label: selectedPosition?.label}}
          onOptionSelect={(e) => {
            const newSelected = positions?.filter((item) => item.value === e.target.value.value);
            setSelectedPosition(newSelected[0]);
          }}
        />
      </div>
      {/* Buttons */}
      <SaveCancelButtons
        onCancel={() => {
          setSelectedMagazine(prefilledMagazine);
          onCancel();
        }}
        onSave={editPalletPosition}
      />
    </div>
  );
};

export default Bancali;
