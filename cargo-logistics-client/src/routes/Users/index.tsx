import { enqueueSnackbar } from "notistack";
import QuickActions from "../../components/QuickActions";

import SaveCancelButtons from "../../components/SaveCancelButtons";
import renderInput from "../../components/core/RenderInput";
import { UserTypes } from "../../enum";
import UsersShimmering from "./UsersShimmering";
import useUsers from "./useUsers";
import TryAgain from "../../components/core/TryAgain";
import BulletListItem from "../../components/core/BulletListItem";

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

  if (isLoadingUsers) {
    return <UsersShimmering />;
  }

  if (isErrorUsers) {
    return <TryAgain retryFn={refetchUsers} />;
  }

  return (
    <div>
      {/* Actions */}
      <QuickActions actions={actions} />

      <div className="ml-xl">
        {/* Title */}
        <h1 className="flex page-title text-2xl my-4">Utenti</h1>

        <div className="grid grid-cols-3 gap-4">
          <div className="flex flex-col justify-start items-start">
            <h2 className="w-fit text-xl my-8">Admministratori</h2>
            <div>
              {users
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
                            state: "VISUALIZE"
                          });
                        }}
                        className={`text-blue ${el.id == selectedUserId ? 'bg-gray-300' : ''}`}
                      >
                        {el.name}
                      </div>
                    </BulletListItem>
                  );
                })}
            </div>
          </div>
          <div className="flex flex-col justify-start items-start">
            <h2 className="w-fit text-xl my-8">Coworker</h2>
            <div>
              {users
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
                            state: "VISUALIZE"
                          });
                        }}
                        className={`text-blue ${el.id == selectedUserId ? 'bg-gray-300' : ''}`}
                      >
                        {el.name}
                      </div>
                    </BulletListItem>
                  );
                })}
            </div>
          </div>
          <div className="flex flex-col">
            {showUtilsColumn.status && (
              <>
                {(showUtilsColumn.state === "NEW" ||
                  showUtilsColumn.state === "EDIT") && (
                  <div>
                    <h2 className="w-fit text-xl my-8">
                      {showUtilsColumn.state === "EDIT"
                        ? formValues[fieldNames.name]
                        : "Nuovo Utente"}{" "}
                    </h2>
                    <div>
                      {userInputs?.map((field) => {
                        return renderInput({
                          fieldName: field.fieldName,
                          value: formValues[field.fieldName],
                          label: field.label,
                          fieldType: field.fieldType,
                          options: field.options,
                          handleInputChange,
                          isInputRadio: field.isInputRadio,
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
                          showUtilsColumn.state === "EDIT"
                            ? editUser(selectedUserId)
                            : saveUser();
                        }}
                      />
                    </div>
                  </div>
                )}

                {showUtilsColumn.state === "VISUALIZE" && (
                  <>
                    <h2 className="w-fit text-xl my-8">
                      {formValues[fieldNames.name]}
                    </h2>
                    <div className="flex flex-col items-start">
                      {users
                        .filter((it) => it.id == selectedUserId)
                        .map((el) => {
                          return (
                            <div>
                              Email: {el.email}
                              <br></br>
                              Tipo Utente: {el.role}
                              <br></br>
                              {el?.company.length > 0 && (
                                <p>
                                  Clienti:{" "}
                                  {el?.company
                                    .map((_: { label: string }) => _.label)
                                    .join(", ")}
                                </p>
                              )}
                            </div>
                          );
                        })}
                    </div>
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
