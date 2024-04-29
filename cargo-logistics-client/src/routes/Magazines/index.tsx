import { Link } from "react-router-dom";
import Input from "../../components/core/Input";
import EditIcon from "../../assets/Edit.svg";
import MinusIcon from "../../assets/Minus.svg";
import HandleIcon from "../../assets/Handle.svg";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import useMagazines from "./useMagazines";
import { useContext } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import { enqueueSnackbar } from "notistack";
import MagazineShimmering from "./MagazineShimmering";
import TryAgain from "../../components/core/TryAgain";
import useDrag from "../../components/core/DraggableList/useDrag";
import useModifyOrder, { OrderEntities } from "../../hooks/useModifyOrder";

export type MagazineType = {
  id: string;
  label: string;
  name?: string;
};

const Magazines = () => {
  const { setShowConfirmationModal, tabs } = useContext(Context);

  const {
    // QuickActions
    actions,

    // Data
    magazines,

    // Handle adding new magazine
    showNewMagazineForm,
    setShowNewMagazineForm,
    newMagazineInfo,
    setNewMagazineInfo,

    // Handle show edit tools and editing magazine
    showEditingTools,
    showEditMagazine,
    setShowEditMagazine,
    editMagazineInfo,
    setEditMagazineInfo,

    // Loading
    isMagazinesLoading,

    // Error
    errorMagazines,

    // Actions
    addNewMagazine,
    deleteMagazine,
    editMagazine,

    // Retry
    refetchMagazines,
  } = useMagazines(enqueueSnackbar);

  const { changeOrder, isOrderLoading } = useModifyOrder(enqueueSnackbar);

  const { list, handleDragStart, handleDragOver, handleDrop } = useDrag({
    items: magazines,
    // @ts-expect-error-err
    onListChange: (elements) => {
      changeOrder({
        entity: OrderEntities.MAGAZINE,
        elements,
      });
    },
  });

  if (isMagazinesLoading || isOrderLoading) {
    return <MagazineShimmering />;
  }

  if (errorMagazines) {
    return <TryAgain retryFn={() => refetchMagazines()} />;
  }

  return (
    <div className="w-fit ml-4">
      {/* Actions */}
      <QuickActions
        actions={
          tabs &&
          Array.isArray(tabs) &&
          // @ts-expect-error-err
          tabs?.find((item) => item.tabName === Tabs.MAGAZINES)?.canEdit
            ? actions
            : undefined
        }
      />

      {/* Title */}
      <h1 className="w-fit text-2xl my-8">Magazzini Premiere</h1>

      {/* New Magazine */}
      {showNewMagazineForm && (
        <div className="my-8">
          <Input
            label={"Nome Magazzino"}
            inputName={"Nome Magazzino"}
            type="text"
            value={newMagazineInfo}
            onChange={(e) => {
              setNewMagazineInfo(e.target.value);
            }}
          />
          {/* Buttons */}
          <SaveCancelButtons
            onCancel={() => {
              setShowNewMagazineForm(false);
            }}
            onSave={addNewMagazine}
          />
        </div>
      )}

      {/* List of magazines */}
      <ul className="flex flex-col list-disc">
        {Array.isArray(magazines) &&
          list?.map((magazine: MagazineType, ind: number) => {
            return (
              <li
                key={`unique_magazines_${ind}`}
                className="w-fit"
                draggable
                onDragStart={(e) => handleDragStart(e, ind)}
              >
                <div>
                  <div className="flex flex-row">
                    {showEditingTools && (
                      <div className="flex flex-row gap-2 mr-2">
                        <img
                          draggable={false}
                          onDragOver={handleDragOver}
                          onDrop={handleDrop}
                          data-index={ind}
                          src={HandleIcon}
                          alt="Handle Icon"
                          className="w-[21px] cursor-pointer"
                        />
                        <img
                          src={EditIcon}
                          alt="Edit Icon"
                          className="w-[21px] cursor-pointer"
                          onClick={() => {
                            setEditMagazineInfo(magazine.label);
                            setShowEditMagazine({ status: true, row: ind });
                          }}
                        />
                        <img
                          src={MinusIcon}
                          alt="Minus Icon"
                          className="w-[21px] cursor-pointer"
                          onClick={() => {
                            setShowConfirmationModal?.({
                              status: true,
                              type: "error",
                              text: `Non puoi cancellare ${magazine.label}?`,
                              onContinue: () => {
                                deleteMagazine(magazine.id.toString());
                              },
                              onCancel: () => {
                                setShowEditMagazine((prev) => ({
                                  ...prev,
                                  status: false,
                                }));
                              },
                            });
                          }}
                        />
                      </div>
                    )}

                    <Link
                      to={`/magazzini/${magazine.id}`}
                      className="text-blue"
                    >
                      {magazine.label}
                    </Link>
                  </div>

                  {showEditMagazine.status && showEditMagazine.row === ind && (
                    <div className="my-8">
                      <Input
                        label={"Nome Magazzino"}
                        inputName={"Edit Magazino"}
                        value={editMagazineInfo}
                        type="text"
                        onChange={(e) => {
                          setEditMagazineInfo(e.target.value);
                        }}
                      />
                      {/* Buttons */}
                      <SaveCancelButtons
                        onCancel={() => {
                          setShowEditMagazine({ status: false, row: 0 });
                          setEditMagazineInfo("");
                        }}
                        onSave={() => {
                          editMagazine(magazine.id);
                          setShowEditMagazine((prev) => ({
                            ...prev,
                            status: false,
                          }));
                        }}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
};

export default Magazines;
