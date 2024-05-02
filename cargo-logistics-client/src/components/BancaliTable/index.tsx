import { bancaliColumns } from "../../routes/Objects/constants";
import noteImg from "../../assets/noteIcon.png";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";

type BancaliTableType = {
    pallets: any;
    onRowClick: (index: number) => void;
    selectedRow?: number;
    onFlagClick: (id: string, flag: boolean) => void;
    showSelection: boolean;
}  

export const BancaliTable = ({
    pallets,
    onRowClick,
    selectedRow,
    onFlagClick,
    showSelection
}: BancaliTableType) => {
    return (
        <>
            {
                pallets?.length ? 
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
                                    key={`${index}-${row.id}`}
                                    className={`mx-8 cursor-pointer ${
                                    (showSelection && selectedRow == index) && "bg-gray-200"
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
                                            className="width-6 h-6"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                onFlagClick(row.id, !row.flag);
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
                    : 
                <div>
                </div>
            }
        </>
    )
}
