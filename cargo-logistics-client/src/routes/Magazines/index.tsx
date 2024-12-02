import { enqueueSnackbar } from "notistack";
import { createRef, useContext } from "react";
import { Link } from "react-router-dom";
import EditIcon from "../../assets/Edit.svg";
import HandleIcon from "../../assets/Handle.svg";
import MinusIcon from "../../assets/Minus.svg";
import BulletListItem from "../../components/core/BulletListItem";
import useDrag from "../../components/core/DraggableList/useDrag";
import Input from "../../components/core/Input";
import TryAgain from "../../components/core/TryAgain";
import QuickActions from "../../components/QuickActions";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import useModifyOrder, { OrderEntities } from "../../hooks/useModifyOrder";
import MagazineShimmering from "./MagazineShimmering";
import useMagazines from "./useMagazines";

export type MagazineType = {
  id: string;
  label: string;
  name?: string;
};

const Magazines = () => {
  const formRef = createRef<HTMLFormElement>();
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
    <div>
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

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">
          MAGAZZINI PRESSO PREMIERE
        </h1>

        <div className="w-fit">
          {/* New Magazine */}
          {showNewMagazineForm && (
            <div className="my-8">
              <form
                action="#"
                ref={formRef}
                onSubmit={(event) => event.preventDefault()}
              >
                <Input
                  label={"Nome Magazzino"}
                  inputName={"Nome Magazzino"}
                  type="text"
                  value={newMagazineInfo}
                  onChange={(e) => {
                    setNewMagazineInfo(e.target.value);
                  }}
                  required
                />
                {/* Buttons */}
                <SaveCancelButtons
                  onCancel={() => {
                    setShowNewMagazineForm(false);
                  }}
                  onSave={() => {
                    if (formRef.current?.checkValidity()) addNewMagazine();
                  }}
                />
              </form>
            </div>
          )}

          {/* List of magazines */}
          <div className="flex flex-col">
            {Array.isArray(magazines) &&
              magazines.length === 0 &&
              !showNewMagazineForm && <p>No magazzini</p>}
            {Array.isArray(magazines) &&
              list?.map((magazine: MagazineType, ind: number) => {
                return (
                  <div
                    key={`unique_magazines_${ind}`}
                    className="w-fit"
                    draggable
                    onDragStart={(e) => handleDragStart(e, ind)}
                  >
                    <div>
                      <BulletListItem>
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
                                  setShowEditMagazine({
                                    status: true,
                                    row: ind,
                                  });
                                }}
                              />
                              <img
                                src={MinusIcon}
                                alt="Minus Icon"
                                className="w-[21px] cursor-pointer"
                                onClick={() => {
                                  setShowConfirmationModal?.({
                                    status: true,
                                    type: "warning",
                                    text: `Sicuro di voler cancellare il magazzino ${magazine.label}?`,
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
                            to={`/magazzini/${magazine.id}?magazineName=${magazine.label}`}
                            className="text-blue"
                          >
                            {magazine.label}
                          </Link>
                        </div>
                      </BulletListItem>

                      {showEditMagazine.status &&
                        showEditMagazine.row === ind && (
                          <div className="my-8">
                            <form
                              action="#"
                              ref={formRef}
                              onSubmit={(event) => event.preventDefault()}
                            >
                              <Input
                                label={"Nome Magazzino"}
                                inputName={"Edit Magazino"}
                                value={editMagazineInfo}
                                type="text"
                                onChange={(e) => {
                                  setEditMagazineInfo(e.target.value);
                                }}
                                required
                              />
                              {/* Buttons */}
                              <SaveCancelButtons
                                onCancel={() => {
                                  setShowEditMagazine({
                                    status: false,
                                    row: 0,
                                  });
                                  setEditMagazineInfo("");
                                }}
                                onSave={() => {
                                  if (formRef.current?.checkValidity()) {
                                    editMagazine(magazine.id);
                                  }
                                }}
                              />
                            </form>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Magazines;
