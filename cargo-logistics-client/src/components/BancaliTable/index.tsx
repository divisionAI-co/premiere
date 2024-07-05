import { bancaliColumns } from "../../routes/Objects/constants";
import noteImg from "../../assets/noteIcon.png";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";
import ImagePlaceholder from "../../assets/ImagePlaceholder.png";

type BancaliTableType = {
  pallets: any;
  onRowClick: (index: number) => void;
  selectedRow?: number;
  onFlagClick: (id: string, flag: boolean) => void;
  showSelection: boolean;
  emptyText?: string;
};

export const BancaliTable = ({
  pallets,
  onRowClick,
  selectedRow,
  onFlagClick,
  showSelection,
  emptyText = 'There are no pallets in this magazine'
}: BancaliTableType) => {
  return (
    <div>
      {pallets?.length > 0 ? (
        <table className="min-w-full leading-normal mt-10">
          <thead className="border-b-2 border-gray">
            <tr>
              {bancaliColumns?.map((item) => {
                return (
                  <th
                    key={`bancali_table_column_name${item.label}`}
                    className={`pr-3 py-2 text-xs font-bold tracking-wider text-${item?.direction ??'left'}`}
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
                      key={`${index}-${row.id}`}
                      className={`mx-8 cursor-pointer ${
                        showSelection && selectedRow == index && "bg-gray-200"
                      }`}
                      onClick={() => onRowClick(index)}
                    >
                      {bancaliColumns.map((it: any, ind) => {
                        return (
                          <td
                            className="pr-2 text-left text-xs"
                            key={`row_${ind}_cell`}
                          >
                            {it.key === "isFlagged" ? (
                              <img
                                src={row.flag ? FlagSelected : FlagSmall}
                                alt=""
                                crossOrigin=''
                                className="w-5 h-5"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onFlagClick(row.id, !row.flag);
                                }}
                              />
                            ) : it.key === "images" ? (
                                <img
                                crossOrigin=''
                                src={
                                  row[it.key]?.[0]?.content || ImagePlaceholder
                                }
                                alt="pallet_image"
                                className="w-5 h-5 border"
                              />
                              ) : it.key === "note" ? (
                                  row.note ? 
                                  (<img
                                    src={noteImg}
                                    alt=""
                                    width={15}
                                    height={15}
                                    className="w-5 h-5 border"
                                    data-tip={row[it.key]}
                                    title={row[it.key]}
                                  />) : <div></div>
                            ) : it.key === "entryDate" ? (
                              <>{row[it.key]}</>
                            ) : it.key === "position" ? (
                              <div>
                                {`${row?.aisle}-${row?.position}-${row?.post}`}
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
      ) : (
          <div className="flex mt-10">{emptyText}</div>
      )}
    </div>
  );
};
