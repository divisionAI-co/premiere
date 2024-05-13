import { enqueueSnackbar } from "notistack";
import QuickActions from "../../components/QuickActions";

import SaveCancelButtons from "../../components/SaveCancelButtons";
import renderInput from "../../components/core/RenderInput";
import { UserTypes } from "../../enum";
import UsersShimmering from "./UsersShimmering";
import useUsers from "./useUsers";
import TryAgain from "../../components/core/TryAgain";
import BulletListItem from "../../components/core/BulletListItem";
import { createRef, useMemo } from "react";

const Users = () => {
  const {
    // QuickActions
    actions,

    // Data
    users,

    // Used to show the inputs
    showUtilsColumn,
    setShowUtilsColumn,

    // Handle form creation and change
    formValues,
    setFormValues,
    fieldNames,
    userInputs,
    handleInputChange,

    // Keep track of selected user
    selectedUserId,
    setSelectedUserId,

    // Modify user
    editUser,
    saveUser,

    // Loading
    isLoadingUsers,

    // Error
    isErrorUsers,

    // Retry
    refetchUsers,
  } = useUsers(enqueueSnackbar);
  const formRef = createRef<HTMLFormElement>();
  const actionsToShow = useMemo(() => {
    return selectedUserId
      ? actions
      : actions.filter((it) => !it.isDependentOnRowSelect);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, actions]);

  if (isLoadingUsers) {
    return <UsersShimmering />;
  }

  if (isErrorUsers) {
    return <TryAgain retryFn={refetchUsers} />;
  }

  return (
    <div>
      {/* Actions */}
      <QuickActions actions={actionsToShow} />

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">Utenti</h1>

        <div className="flex flex-row gap-2">
          <div className="basis-1/3">
            <h2 className="text-xl page-subtitle">Admministratori</h2>
            <div className="mx-xl">
              {users?.filter((item) => item.role == UserTypes.ADMINISTRATOR)
                .length > 0 ? (
                users
                  ?.filter((item) => item.role == UserTypes.ADMINISTRATOR)
                  .map((el) => {
                    return (
                      <BulletListItem>
                        <div
                          key={el.id}
                          onClick={() => {
                            setSelectedUserId(el.id);
                            setShowUtilsColumn({
                              status: true,
                              state: "VISUALIZE",
                            });
                          }}
                          className={`text-blue cursor-pointer ${
                            el.id == selectedUserId ? "bg-gray-300" : ""
                          }`}
                        >
                          {el.name}
                        </div>
                      </BulletListItem>
                    );
                  })
              ) : (
                <div>There are no user admins at the moment.</div>
              )}
            </div>
          </div>
          <div className="basis-1/3">
            <h2 className="text-xl page-subtitle">Coworker</h2>
            <div className="mx-xl">
              {users?.filter((item) => item.role == UserTypes.COWORKER).length >
              0 ? (
                users
                  ?.filter((item) => item.role == UserTypes.COWORKER)
                  .map((el) => {
                    return (
                      <BulletListItem>
                        <div
                          key={el.id}
                          onClick={() => {
                            setSelectedUserId(el.id);
                            setShowUtilsColumn({
                              status: true,
                              state: "VISUALIZE",
                            });
                          }}
                          className={`text-blue cursor-pointer ${
                            el.id == selectedUserId ? "bg-gray-300" : ""
                          }`}
                        >
                          {el.name}
                        </div>
                      </BulletListItem>
                    );
                  })
              ) : (
                <div>There are no coworker users at the moment</div>
              )}
            </div>
          </div>
          <div className="basis-1/3">
            {showUtilsColumn.status && (
              <>
                {(showUtilsColumn.state === "NEW" ||
                  showUtilsColumn.state === "EDIT") && (
                  <div>
                    <h2 className="text-xl page-subtitle">
                      {showUtilsColumn.state === "EDIT"
                        ? formValues[fieldNames.name]
                        : "Nuovo Utente"}{" "}
                    </h2>
                    <div>
                      <form action="#" ref={formRef} onSubmit={event => event.preventDefault() }>
                          {userInputs?.map((field) => {
                            return renderInput({
                              fieldName: field.fieldName,
                              value: formValues[field.fieldName],
                              label: field.label,
                              fieldType: field.fieldType,
                              options: field.options,
                              handleInputChange,
                              isInputRadio: field.isInputRadio,
                              required: field.required,
                            });
                          })}
                          <SaveCancelButtons
                            onCancel={() => {
                              // @ts-expect-error-err
                              setShowUtilsColumn((prev: object) => ({
                                ...prev,
                                status: false,
                              }));
                              setFormValues({});
                            }}
                            onSave={() => {
                              if(formRef.current?.checkValidity()){
                                showUtilsColumn.state === "EDIT"
                                  ? editUser(selectedUserId)
                                  : saveUser();
                              }
                            }}
                          />
                      </form>
                    </div>
                  </div>
                )}

                {showUtilsColumn.state === "VISUALIZE" && (
                  <>
                    {users
                      .filter((it) => it.id == selectedUserId)
                      .map((el) => {
                        return (
                          <>
                            <h2 className="text-xl page-subtitle">{el.name}</h2>
                            <div>
                              <div className="flex flex-row text-start mx-4">
                                <div className="basis-1/2 font-bold">
                                  Email:
                                </div>
                                <div className="basis-1/2">{el.email}</div>
                              </div>
                              <div className="flex flex-row text-start mx-4">
                                <div className="basis-1/2 font-bold">
                                  Tipo Utente:
                                </div>
                                <div className="basis-1/2">{el.role}</div>
                              </div>
                              {el?.company.length > 0 && (
                                <div className="flex flex-row text-start mx-4">
                                  <div className="basis-1/2 font-bold">
                                    Clienti:
                                  </div>
                                  <div className="basis-1/2">
                                    {el?.company
                                      .map((_: { label: string }) => _.label)
                                      .join(", ")}
                                  </div>
                                </div>
                              )}
                            </div>
                          </>
                        );
                      })}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Users;
