import { createRef, useEffect, useState } from "react";
import EditIcon from "../../assets/Edit.svg";
import MinusIcon from "../../assets/Minus.svg";
import HandleIcon from "../../assets/Handle.svg";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import renderInput from "../../components/core/RenderInput";
import useModifyOrder, { OrderEntities } from "../../hooks/useModifyOrder";
import { enqueueSnackbar } from "notistack";
import useDrag from "../../components/core/DraggableList/useDrag";
import BulletListItem from "../../components/core/BulletListItem";

type EditComponentProps = {
  label: string;
  items: {
    label: string;
    departments?: string[];
  }[];
  showModify: {
    status: boolean;
    newInput: boolean;
  };
  inputs: object[];
  onChange: (val: unknown) => void;
  onCancel: () => void;
  onSave: () => void;
  onEditSave: (id: string) => void;
  onDelete: (id: string) => void;
  orderEntity: OrderEntities;
  noItemsMessage: string;
};

const EditComponent = ({
  label,
  items,
  showModify,
  inputs,
  onChange,
  onCancel,
  onSave,
  onEditSave,
  onDelete,
  orderEntity,
  noItemsMessage,
}: EditComponentProps) => {
  // Department
  const formRef = createRef<HTMLFormElement>();
  const [editInfo, setEditInfo] = useState({});
  const [showEditRow, setShowEditRow] = useState({
    status: false,
    row: 0,
  });

  useEffect(() => {
    setEditInfo("");
    setShowEditRow((prev) => ({ ...prev, status: false }));
  }, [showModify.newInput]);

  useEffect(() => {
    onChange(editInfo);
  }, [editInfo]);

  const { changeOrder, isOrderLoading } = useModifyOrder(enqueueSnackbar);

  const { list, handleDragStart, handleDragOver, handleDrop } = useDrag({
    items,
    // @ts-expect-error-err
    onListChange: (elements) => {
      changeOrder({
        entity: orderEntity,
        elements,
      });
    },
  });

  if (isOrderLoading) {
    return <div>Loading...</div>;
  }

  if (!items || !Array.isArray(items)) {
    return;
  }

  return (
    <div>
      <h2 className="text-xl page-subtitle mb-4">{label}</h2>
      <div>
        {list.length > 0 ? (
          list.map((item, ind) => {
            return (
              <div
                key={`edit_component_${ind}`}
                draggable
                onDragStart={(e) => handleDragStart(e, ind)}
              >
                <BulletListItem>
                  <div className="flex items-center">
                    <div className="">
                      {showModify.status && !showModify.newInput && (
                        <div className="flex gap-2">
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
                              inputs.forEach((element) => {
                                setEditInfo((prev) => ({
                                  ...prev,
                                  [element.name]: item[element.name],
                                }));
                              });

                              setShowEditRow({ status: true, row: ind });
                            }}
                          />
                          <img
                            src={MinusIcon}
                            alt="Minus Icon"
                            className="w-[21px] cursor-pointer"
                            onClick={() => {
                              onDelete(item.id);
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="pl-2">
                      <p>{item[inputs[0]?.name]}</p>
                      <p>
                        {item?.departments
                          ?.map((item) => item.label)
                          .join(", ")}
                      </p>
                    </div>
                  </div>
                </BulletListItem>

                {showEditRow.status && showEditRow.row === ind && (
                  <div className="flex flex-col my-4">
                    <form
                      action="#"
                      ref={formRef}
                      onSubmit={(event) => event.preventDefault()}
                    >
                      {inputs?.map((input) => {
                        return renderInput({
                          fieldName: input.name,
                          value: editInfo[input.name],
                          label: input.label,
                          fieldType: input.type,
                          handleInputChange: (e) => {
                            setEditInfo((prev) => ({
                              ...prev,
                              [input.name]: e.target.value,
                            }));
                          },
                          options: input.options,
                          isInputRadio: false,
                          pattern: input?.pattern,
                          inputType: input?.inputType,
                          required: input?.required,
                        });
                      })}

                      {/* Buttons */}
                      <SaveCancelButtons
                        onCancel={onCancel}
                        onSave={() => {
                          if (formRef.current?.checkValidity())
                            onEditSave(item.id);
                        }}
                      />
                    </form>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div>{noItemsMessage}</div>
        )}
      </div>
      {showModify?.status && showModify?.newInput && (
        <div className="my-8">
          <form
            action="#"
            ref={formRef}
            onSubmit={(event) => event.preventDefault()}
          >
            {inputs?.map((input) => {
              return renderInput({
                fieldName: input.name,
                value: editInfo[input.name],
                label: input.label,
                fieldType: input.type,
                handleInputChange: (e) => {
                  setEditInfo((prev) => ({
                    ...prev,
                    [input.name]: e.target.value,
                  }));
                },
                options: input.options,
                isInputRadio: false,
                pattern: input?.pattern,
                inputType: input?.inputType,
                required: input?.required,
              });
            })}

            {/* Buttons */}
            <SaveCancelButtons
              onCancel={onCancel}
              onSave={() => {
                if (formRef.current?.checkValidity()) onSave?.();
              }}
            />
          </form>
        </div>
      )}
    </div>
  );
};

export default EditComponent;
