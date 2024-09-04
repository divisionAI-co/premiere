import { useParams } from "react-router-dom";
import QuickActions from "../../components/QuickActions";
import EditComponent from "./EditComponent";
import useClientDetails from "./useClientDetails";
import { enqueueSnackbar } from "notistack";
import ClientDetailsShimmer from "./ClientDetailsShimmer";
import TryAgain from "../../components/core/TryAgain";
import { useContext } from "react";
import { Context } from "../../context";
import { Tabs } from "../../enum";
import { OrderEntities } from "../../hooks/useModifyOrder";

const ClientDetails = () => {
  const { clientId } = useParams();
  const { tabs } = useContext(Context);

  const {
    // QuickActions
    actions,

    // Data
    client,
    users,
    magazines,
    departments,

    // Inputs
    departmentInputs,
    userInputs,
    magazineInputs,

    // Keeps track of the values selected
    setEditInfo,

    // Keep track of row and showing of the inputs
    modifyDepartment,
    modifyMagazine,
    modifyUser,
    hideDepartmentInputs,
    hideMagazineInputs,
    hideUserInputs,

    // CRUD Department
    addDepartment,
    editDepartment,
    deleteDepartment,

    // CRUD Magazines
    addMagazine,
    editMagazine,
    deleteMagazine,

    // CRUD User
    addUser,
    editUser,
    deleteUser,

    // Errors
    errorClient,
    errorDepartments,
    errorMagazines,
    errorUsers,

    // Loading
    isClientLoading,
    isDepartmentsLoading,
    isMagazinesLoading,
    isUsersLoading,

    // Retries
    retryClient,
    refetchDepartments,
    refetchMagazines,
    refetchUsers,
  } = useClientDetails(clientId!, enqueueSnackbar);

  if (
    isClientLoading ||
    isDepartmentsLoading ||
    isMagazinesLoading ||
    isUsersLoading
  ) {
    return <ClientDetailsShimmer />;
  }

  if (errorClient) {
    return (
      <div className="w-full flex flex-col justify-center items center h-full">
        <TryAgain retryFn={retryClient} />
      </div>
    );
  }

  return (
    <div>
      {/* Actions */}
      <QuickActions
        actions={
          tabs &&
          Array.isArray(tabs) &&
          // @ts-expect-error-err
          tabs?.find((item) => item.tabName === Tabs.CLIENTS)?.canEdit
            ? actions
            : [actions[0]]
        }
      />

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">{`[${client?.code}] ${client?.name}`}</h1>

        {/* 3 column grid */}

        <div className="grid grid-cols-3 gap-4">
          {/* Column 1 */}
          <div className="flex flex-col">
            {errorDepartments ? (
              <div className="w-full flex flex-col justify-center items center h-full">
                <TryAgain retryFn={refetchDepartments} />
              </div>
            ) : (
              <EditComponent
                label={"DIPARTIMENTI"}
                items={departments}
                showModify={modifyDepartment}
                inputs={departmentInputs}
                onChange={(value) => {
                  // @ts-expect-error-err
                  setEditInfo((prev) => ({
                    ...prev,
                    department: value,
                  }));
                }}
                onCancel={hideDepartmentInputs}
                onSave={addDepartment}
                onEditSave={editDepartment}
                onDelete={deleteDepartment}
                orderEntity={OrderEntities.DEPARTMENT}
                noItemsMessage={"Non esistono Dipartimenti per questo cliente"}
              />
            )}
          </div>

          {/* Column 2 */}
          <div className="flex flex-col">
            {errorMagazines ? (
              <div className="w-full flex flex-col justify-center items center h-full">
                <TryAgain retryFn={refetchMagazines} />
              </div>
            ) : (
              <EditComponent
                label={"PROVENIENZA/DESTINAZIONE"}
                items={magazines}
                showModify={modifyMagazine}
                inputs={magazineInputs}
                onChange={(value) => {
                  // @ts-expect-error-err
                  setEditInfo((prev) => ({
                    ...prev,
                    magazine: value,
                  }));
                }}
                onCancel={hideMagazineInputs}
                onSave={addMagazine}
                onEditSave={editMagazine}
                onDelete={deleteMagazine}
                orderEntity={OrderEntities.MAGAZINE}
                noItemsMessage={"Non esistono Destinazioni per questo cliente"}
              />
            )}
          </div>

          {/* Column 3 */}
          <div className="flex flex-col">
            {errorUsers ? (
              <div className="w-full flex flex-col justify-center items center h-full">
                <TryAgain retryFn={refetchUsers} />
              </div>
            ) : (
              <EditComponent
                label={"UTENTI"}
                items={users}
                showModify={modifyUser}
                inputs={userInputs}
                // @ts-expect-error-err
                onChange={(value: {
                  userName: string;
                  login: string;
                  password: string;
                  department: string;
                }) => {
                  // @ts-expect-error-err
                  setEditInfo((prev) => ({
                    ...prev,
                    user: value,
                  }));
                }}
                onCancel={hideUserInputs}
                onSave={addUser}
                onEditSave={editUser}
                onDelete={deleteUser}
                orderEntity={OrderEntities.USER}
                noItemsMessage={"Non esistono Utenti per questo cliente"}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDetails;
