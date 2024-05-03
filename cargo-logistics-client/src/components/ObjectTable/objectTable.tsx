import moment from "moment";
import { objectTypeColumns } from "../../routes/Objects/constants";
import noteImg from "../../assets/noteIcon.png";
import FlagSmall from "../../assets/FlagSmall.png";
import FlagSelected from "../../assets/FlagIconSelected.png";

type StoreObject = {
    pallet: {
        location: { warehouse: { name: string }, coordinates: string }
    },
    entryDate: string;
    updatedAt: string;
    id: string;
    flag: string;
    magazine: string;
    position: string;
}

type ObjectTableType = {
    storageObjects?: any;
    selectedObject: number;
    setSelectedObject: (storedObject: any) => void;
    storeObjectFlag: (id: string, flag: boolean) => void;
    errorMessage?: string;
}

export const ObjectTable = ({
    storageObjects,
    selectedObject,
    setSelectedObject,
    storeObjectFlag,
    errorMessage = 'Non sono presenti istanze associate a questo tipo.'
}: ObjectTableType) => {
    return (
        <>
            {
                storageObjects?.length ? 
                <>
                    {Array.isArray(storageObjects) && (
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
                            {storageObjects?.map((row, index) => {
                            row["magazine"] = row.pallet.location.warehouse.name;
                            row["position"] = row.pallet.location.coordinates;
                            row.entryDate = row.entryDate.includes(".")
                                ? moment(row.entryDate).format("DD/MM/YYYY")
                                : row.entryDate;
                            row.updatedAt = row.updatedAt.includes(".")
                                ? moment(row.updatedAt).format("DD/MM/YYYY")
                                : row.updatedAt;

                            return (
                                <>
                                <tr key={index} className={`mx-8 cursor-pointer`}>
                                    {objectTypeColumns.map((it, ind) => {
                                    return (
                                        <td
                                        className={`pr-2 text-left text-xs ${
                                            selectedObject?.index === index &&
                                            "bg-gray-200"
                                        }`}
                                        key={`row_${ind}_cell`}
                                        onClick={() => {
                                            setSelectedObject({ ...row, index: index });
                                        }}
                                        >
                                        {it.key === "isFlagged" ? (
                                            <img
                                            src={row.flag ? FlagSelected : FlagSmall}
                                            alt=""
                                            className="width-6 h-6 border"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                storeObjectFlag(row.id, !row.flag);
                                            }}
                                            />
                                        ) : it.key === "image" ? (
                                            <img
                                            src={row[it.key]}
                                            alt=""
                                            className="width-6 h-6 border"
                                            />
                                        ) : it.key === "note" ? (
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
                    )}
                    </> :
                     <div className="flex">
                        {errorMessage}
                    </div>
            }
        </>
    )
}
