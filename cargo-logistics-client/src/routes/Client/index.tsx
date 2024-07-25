import QuickActions from "../../components/QuickActions";
import Input from "../../components/core/Input";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import EditIcon from "../../assets/Edit.svg";
import MinusIcon from "../../assets/Minus.svg";
import HandleIcon from "../../assets/Handle.svg";
import { Link } from "react-router-dom";
import useClients from "./useClients";
import { useContext } from "react";
import { Context } from "../../context";
import { ClientType } from "../../enum";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { enqueueSnackbar } from "notistack";
import { Tabs } from "../../enum";
import useDrag from "../../components/core/DraggableList/useDrag";
import useModifyOrder, { OrderEntities } from "../../hooks/useModifyOrder";
import BulletListItem from "../../components/core/BulletListItem";
import CheckBox from "../../components/core/Checkbox/index";

const Clients = () => {
  const { setShowConfirmationModal, tabs } = useContext(Context);

  const {
    // QuickActions
    actions,

    // New Client
    showNewClientInputs,
    setShowNewClientInputs,
    newClientInfo,
    setNewClientInfo,
    saveClient,

    // Editing tools
    showEditingTools,
    setShowEditingTools,

    // Edit existing client
    showEditClient,
    setShowEditClient,
    editClientInfo,
    setEditClientInfo,
    editClient,

    //Others
    clients,
    isLoading,
    isFetching,
    isPending,
    clientsError,

    // Fn
    refetchClients,
    deleteClient,
  } = useClients(enqueueSnackbar);

  const { changeOrder, isOrderLoading } = useModifyOrder(enqueueSnackbar);

  const { list, handleDragStart, handleDragOver, handleDrop } = useDrag({
    items: clients,
    // @ts-expect-error-err
    onListChange: (elements) => {
      changeOrder({
        entity: OrderEntities.COMPANIES,
        elements,
      });
    },
  });

  if (isLoading || isFetching || isPending || isOrderLoading) {
    return (
      <div className="w-full flex flex-col items-start justify-start my-8">
        <Skeleton
          count={2}
          inline
          baseColor={"#e6edf0"}
          width={120}
          height={30}
          className="mr-10 my-5"
        />

        <Skeleton
          count={1}
          inline
          baseColor={"#e6edf0"}
          width={100}
          height={35}
          className="mr-10 my-5"
        />

        <div>
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="my-1"
          />
        </div>
      </div>
    );
  }

  if (clientsError) {
    // @ts-expect-error-error
    if (clientsError?.response?.status == 500) {
      return (
        <div className="w-full flex flex-col items-start justify-start my-8">
          Qualcosa è andato storto!
          <button className="cursor-pointer" onClick={() => refetchClients()}>
            Retry
          </button>
        </div>
      );
    } else {
      enqueueSnackbar(clientsError?.message || "Qualcosa è andato storto!", {
        variant: "error",
      });
    }
  }

  return (
    <div className="flex flex-col">
      {/* Actions */}
      <QuickActions
        actions={
          tabs &&
          Array.isArray(tabs) &&
          // @ts-expect-error-err
          tabs?.find((item) => item.tabName === Tabs.CLIENTS)?.canEdit
            ? actions
            : undefined
        }
      />

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">Cliente</h1>

        <div className="w-fit">
          {/* New Client */}
          {showNewClientInputs && (
            <div className="my-8">
              <Input
                label={"Nome Cliente"}
                inputName={"Nome Cliente"}
                type="text"
                value={newClientInfo.label}
                onChange={(e) => {
                  setNewClientInfo((prev) => ({
                    ...prev,
                    label: e.target.value,
                  }));
                }}
              />
              <Input
                label={"Codice Cliente"}
                inputName={"Edit Cliente"}
                value={newClientInfo.code}
                type="text"
                pattern="^[a-zA-Z0-9]{0,5}$"
                onChange={(e) => {
                  setNewClientInfo((prev) => ({
                    ...prev,
                    code: e.target.value,
                  }));
                }}
              />
              <CheckBox
                isChecked={newClientInfo.gucciShowroom === 1}
                label={"Mostra Campi Gucci"}
                onClick={() => {
                  if (newClientInfo.gucciShowroom === 1) {
                    setNewClientInfo((prev) => ({
                      ...prev,
                      gucciShowroom: 0,
                    }));
                  } else {
                    setNewClientInfo((prev) => ({
                      ...prev,
                      gucciShowroom: 1,
                    }));
                  }
                }}
              />
              {/* Buttons */}
              <SaveCancelButtons
                onCancel={() => {
                  setShowNewClientInputs(false);
                  setNewClientInfo({ label: "", code: "", gucciShowroom: 0 });
                }}
                onSave={saveClient}
              />
            </div>
          )}

          {/* List of clients */}
          <div className="flex flex-col">
            {Array.isArray(list) &&
              list.length === 0 &&
              !showNewClientInputs && <p>No Cliente</p>}
            {Array.isArray(list) &&
              list?.map((client: ClientType, ind: number) => (
                <div
                  key={`unique_clients_${ind}`}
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
                                setEditClientInfo((prev) => ({
                                  ...prev,
                                  label: client.label,
                                  code: client.code,
                                  gucciShowroom: client.gucciShowroom,
                                }));
                                setShowEditClient({ status: true, row: ind });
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
                                  text: `Sei sicuro di voler eliminare la cliente ${client.label}?`,
                                  onContinue: () => {
                                    deleteClient(client.id.toString());
                                  },
                                  onCancel: () => {
                                    setShowEditClient((prev) => ({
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
                          to={`/clients/${client.id}`}
                          className="text-blue"
                        >
                          {`[${client.code}] ${client.label}`}
                        </Link>
                      </div>
                    </BulletListItem>
                    {showEditClient?.status && showEditClient?.row === ind && (
                      <div className="my-8">
                        <Input
                          label={"Nome Cliente"}
                          inputName={"Edit Cliente"}
                          value={editClientInfo.label}
                          type="text"
                          onChange={(e) => {
                            setEditClientInfo((prev) => ({
                              ...prev,
                              label: e.target.value,
                            }));
                          }}
                        />
                        <Input
                          label={"Codice Cliente"}
                          inputName={"Edit Cliente"}
                          value={editClientInfo.code}
                          type="input"
                          onChange={(e) => {
                            setEditClientInfo((prev) => ({
                              ...prev,
                              code: e.target.value,
                            }));
                          }}
                        />
                        <CheckBox
                          isChecked={editClientInfo.gucciShowroom === 1}
                          label={"Mostra Campi Gucci"}
                          onClick={() => {
                            if (editClientInfo.gucciShowroom === 1) {
                              setEditClientInfo((prev) => ({
                                ...prev,
                                gucciShowroom: 0,
                              }));
                            } else {
                              setEditClientInfo((prev) => ({
                                ...prev,
                                gucciShowroom: 1,
                              }));
                            }
                          }}
                        />
                        {/* Buttons */}
                        <SaveCancelButtons
                          onCancel={() => {
                            setShowEditClient({ status: false, row: 0 });
                            setShowEditingTools(false);
                          }}
                          onSave={() => {
                            editClient(client.id);
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Clients;
