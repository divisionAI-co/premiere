import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import moment from "moment";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FlagSelected from "../../assets/FlagIconSelected.png";
import FlagSmall from "../../assets/FlagSmall.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";
import noteImg from "../../assets/noteIcon.png";
import Pagination from "../../components/core/Pagination";
import Select from "../../components/core/Select";
import TryAgain from "../../components/core/TryAgain";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { SearchResults as SearchResultsEnum, StorageObject } from "../../enum";
import { objectTypeColumns } from "../Objects/constants";
import useSearchResults from "./useSearchResults";

const SearchResults = ({
  searchResults,
  totalPages,
  pageNumber,
  articlesPerPage,
  setPageNumber,
  setArticlesPerPage,
  storeObjectFlag,
  research,
  showQuickActions = false,
}: {
  searchResults: SearchResultsEnum;
  totalPages: number;
  pageNumber: number;
  articlesPerPage: number;
  setPageNumber: React.Dispatch<React.SetStateAction<number>>;
  setArticlesPerPage: React.Dispatch<React.SetStateAction<number>>;
  storeObjectFlag: (id: number, flag: boolean) => void;
  research: () => void;
  showQuickActions?: boolean;
}) => {
  const navigate = useNavigate();
  const { generateExcel } = useSearchResults();

  const [magazineInput, setMagazineInput] = useState({
    label: "",
    value: "",
  });
  const [clientInput, setClientInput] = useState();
  const [showInputs, setShowInputs] = useState({
    shouldShow: false,
    inputs: ["magazine"],
  });

  const actions = [
    {
      label: "Spedisci",
      onClick: () => {
        refetchClients();
        setShowInputs({
          shouldShow: true,
          inputs: ["magazine", "client"],
        });
      },
    },
    {
      label: "Ricevi",
      onClick: () => {
        refetchMagazines();
        setShowInputs({
          shouldShow: true,
          inputs: ["magazine"],
        });
      },
    },
    {
      label: "XLSX",
      onClick: () => {
        setShowInputs((prev) => ({
          ...prev,
          shouldShow: false,
        }));
        generateExcel(searchResults);
      },
    },
  ];

  const handleOptionSelect = (e) => {
    switch (e.target.name) {
      case "client": {
        setClientInput(e.target.value);
        break;
      }
      case "magazine": {
        setMagazineInput(e.target.value);
      }
    }
  };

  const {
    data: clientsRes,
    isFetching: isLoading,
    error: clientsError,
    refetch: refetchClients,
  } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const res = await axios.get(
        `${process.env.REACT_URI}/api/clientCompanies`
      );

      const mappedResponse =
        Array.isArray(res?.data?.data) &&
        res?.data?.data?.map((item: { id: string; name: string }) => {
          return { value: item.id, label: item.name };
        });

      return mappedResponse;
    },
    enabled: false,
  });

  const {
    data: magazinesRes,
    isFetching: isLoadingMagazines,
    error: magazinesError,
    refetch: refetchMagazines,
  } = useQuery({
    queryKey: ["magazines"],
    queryFn: async () => {
      const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`);

      const mappedResponse =
        Array.isArray(res?.data?.data) &&
        res?.data?.data?.map((item: { id: string; name: string }) => {
          return { value: item.id, label: item.name };
        });

      return mappedResponse;
    },
    enabled: false,
  });

  enum CHANGE_LOCATION_TYPES {
    RECEIVE = "RECEIVE",
    MOVE_OUT = "MOVE_OUT",
  }

  const {
    data: clientsMagazines,
    isFetching: isLoadingClientsLocation,
    error: clientsMagazinesError,
    refetch: refetchClientsMagazines,
  } = useQuery({
    queryKey: ["clientsMagazines", clientInput?.value],
    queryFn: async () => {
      const res = await axios.get(`${process.env.REACT_URI}/api/warehouses`, {
        params: {
          clientCompanyId: clientInput?.value,
        },
      });

      const mappedResponse =
        Array.isArray(res?.data?.data) &&
        res?.data?.data?.map((item: { id: string; name: string }) => {
          return { value: item.id, label: item.name };
        });

      return mappedResponse;
    },
  });

  const { mutate } = useMutation({
    mutationKey: ["changeLocation"],
    mutationFn: async ({ type }: { type: CHANGE_LOCATION_TYPES }) => {
      const objects: string[] = [];

      Array.isArray(searchResults) &&
        searchResults?.forEach((it) => {
          it?.storageObject?.forEach((el) => {
            objects.push(el.id);
          });
        });

      const res = await axios.post(
        `${process.env.REACT_URI}/api/changeLocation`,
        {
          objects,
          magazineId: magazineInput.value,
          type,
          clientId: clientInput?.value,
        }
      );

      research();

      return res;
    },
  });

  const spedisci = () => {
    mutate({ type: CHANGE_LOCATION_TYPES.MOVE_OUT });
  };

  const ricevi = () => {
    mutate({ type: CHANGE_LOCATION_TYPES.RECEIVE });
  };

  if (clientsError || clientsMagazinesError) {
    return <TryAgain retryFn={research} />;
  }

  return (
    <div className="">
      {showQuickActions && (
        <>
          <QuickActions actions={actions} />

          {showInputs.shouldShow &&
            (isLoading || isLoadingClientsLocation ? (
              <div>Loading...</div>
            ) : (
              <>
                <div className="flex flex-row gap-4 w-fit">
                  {showInputs.inputs.includes("client") && (
                    <Select
                      name="client"
                      label="CLIENTE"
                      options={clientsRes}
                      selectedOption={clientInput}
                      onOptionSelect={handleOptionSelect}
                    />
                  )}

                  <Select
                    name="magazine"
                    label={
                      showInputs.inputs.includes("client")
                        ? "PROVENIENZA/DESTINAZIONE"
                        : "MAGAZZINI PRESSO PREMIERE"
                    }
                    options={
                      showInputs.inputs.includes("client")
                        ? clientsMagazines
                        : magazinesRes
                    }
                    selectedOption={magazineInput}
                    onOptionSelect={handleOptionSelect}
                  />
                </div>
                <div className="w-fit">
                  <SaveCancelButtons
                    onCancel={() => {
                      setShowInputs((prev) => ({ ...prev, shouldShow: false }));
                    }}
                    onSave={() => {
                      showInputs.inputs.includes("client")
                        ? spedisci()
                        : ricevi();
                    }}
                  />
                </div>
              </>
            ))}
        </>
      )}

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">Oggetti</h1>

        {/* Pagination */}
        <Pagination
          totalPages={totalPages}
          pageNumber={pageNumber}
          articlesPerPage={articlesPerPage}
          setPageNumber={setPageNumber}
          setArticlesPerPage={setArticlesPerPage}
        />

        {/* Separate screen */}
        <div className="flex flex-col gap-5">
          {Array.isArray(searchResults) && searchResults?.length > 0 ? (
            <>
              {Array.isArray(searchResults) &&
                searchResults.map((item) => {
                  return (
                    <div
                      className="flex flex-row items-start gap-4 cursor-pointer"
                      onClick={() => {
                        navigate(`/objects/${item.id}`);
                      }}
                    >
                      <img
                        src={
                          item?.file?.[0]?.path
                            ? `${process.env.REACT_URI}/uploads/${item?.file?.[0]?.path}`
                            : ImagePlaceholder
                        }
                        alt="object_type_image"
                        crossOrigin=""
                        className="h-[122px] w-[122px] object-cover border border-black"
                      />
                      <div>
                        <h3 className="flex font-bold">
                          {item?.storageObject?.length
                            ? `${item?.storageObject?.length} x `
                            : ""}
                          {item.name}
                          {` [${item.eanCode}]`}
                        </h3>
                        {/* Table */}
                        <div className="mt-1">
                          <table className="min-w-full leading-normal">
                            <thead className="border-b-2 border-gray">
                              <tr>
                                {objectTypeColumns?.map((item) => {
                                  return (
                                    <th
                                      key={`bancali_table_column_name${item.label}`}
                                      className="pr-3 py-2 text-left text-xs font-bold tracking-wider"
                                    >
                                      {item.label}
                                    </th>
                                  );
                                })}
                              </tr>
                            </thead>
                            <tbody>
                              {Array.isArray(item.storageObject) &&
                                item?.storageObject?.map(
                                  (row: StorageObject, index: number) => {
                                    row.position = `${row?.pallet?.location?.coordinates}, ${row?.pallet?.location?.warehouse?.name}`;
                                    row.entryDate = row.entryDate.includes(".")
                                      ? moment(row.entryDate).format(
                                          "DD/MM/YYYY"
                                        )
                                      : row.entryDate;

                                    return (
                                      <>
                                        <tr key={index} className={`mx-8`}>
                                          {objectTypeColumns.map((it, ind) => {
                                            return (
                                              <td
                                                className="pr-2 text-left text-xs"
                                                key={`row_${ind}_cell`}
                                              >
                                                {it.key === "isFlagged" ? (
                                                  <img
                                                    src={
                                                      row.flag
                                                        ? FlagSelected
                                                        : FlagSmall
                                                    }
                                                    crossOrigin=""
                                                    alt=""
                                                    className="w-5 h-5"
                                                    onClick={async (event) => {
                                                      event.stopPropagation();
                                                      await storeObjectFlag(
                                                        row.id,
                                                        !row.flag
                                                      );
                                                      await research();
                                                    }}
                                                  />
                                                ) : it.key === "images" ? (
                                                  <img
                                                    src={
                                                      row.file?.[0]?.path
                                                        ? `${process.env.REACT_URI}/uploads/${row.file?.[0]?.path}`
                                                        : ImagePlaceholder
                                                    }
                                                    alt=""
                                                    crossOrigin=""
                                                    className="w-5 h-5 border"
                                                  />
                                                ) : it.key === "note" ? (
                                                  <img
                                                    src={noteImg}
                                                    alt=""
                                                    width={15}
                                                    height={15}
                                                    className="w-5 h-5 border"
                                                    data-tip={row[it.key]}
                                                    title={row[it.key]}
                                                  />
                                                ) : it.key === "entryDate" ? (
                                                  <>{row[it.key]}</>
                                                ) : it.key === "position" ? (
                                                  row?.pallet?.location ? (
                                                    <>{row?.position}</>
                                                  ) : (
                                                    <>{row?.warehouse?.name}</>
                                                  )
                                                ) : (
                                                  <>
                                                    {it?.key2
                                                      ? it?.key3
                                                        ? row?.[it.key]?.[
                                                            it.key2
                                                          ]?.[it.key3]
                                                        : row?.[it.key]?.[
                                                            it.key2
                                                          ]
                                                      : row?.[it.key]}
                                                  </>
                                                )}
                                              </td>
                                            );
                                          })}
                                        </tr>
                                      </>
                                    );
                                  }
                                )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </>
          ) : (
            <div className="flex">
              Non sono presenti istanze associate a questo tipo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchResults;
