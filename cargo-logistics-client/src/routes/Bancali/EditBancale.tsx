import { enqueueSnackbar } from "notistack";
import Input from "../../components/core/Input";
import Select from "../../components/core/Select";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { MagazineType } from "../Magazines";
import useEditBancale, { Types } from "./useEditBancale";
import FilesInput from "../../components/core/FilesInput";
import DatePickerComponent from "../../components/core/Datepicker";
import { createRef } from "react";

const EditBancale = ({
  magazines,
  pallet,
  onSave,
  onCancel,
}: {
  magazines: MagazineType[];
  pallet: any;
  onSave: () => void;
  onCancel: () => void;
}) => {
  const {
    fields,
    formValues,
    handleInputChange,
    editPallet,
    handleFilesChanges,
    refetchDepartments,
  } = useEditBancale({
    magazines,
    pallet,
    onSave,
    enqueueSnackbar,
  });
  const formRef = createRef<HTMLFormElement>();
  // console.log("pallet", pallet);
  // console.log("formValues", formValues);
  return (
    <div className="mb-20">
      <h2 className="border-b-2 justify-center border-gray text-lg mb-4 flex flex-row font-bold h-[35px]">
        {pallet?.eanCode ?? "Modifica Bancale"}
      </h2>
      <FilesInput
        limit={2}
        onFilesChange={handleFilesChanges}
        preFilledFiles={pallet?.images}
      />
      <div className="flex flex-col gap-4 min-w-[300px]">
        <form
          action="#"
          ref={formRef}
          onSubmit={(event) => event.preventDefault()}
        >
          {fields.map((field) => {
            // if (field.name === "cdc") {
            //   console.log("field", formValues);
            //   console.log("formValues[field.name]-->", formValues[field.name]);
            // }
            if (field.label === "DIVIDER") {
              return (
                <div className="border-b-2 border-gray-600 my-2">
                  {" "}
                  {field.name}
                </div>
              );
            }
            if (field.type === Types.TEXT) {
              return (
                <Input
                  key={field.name}
                  inputName={field.name}
                  type="text"
                  label={field.label}
                  value={formValues[field.name]}
                  onChange={(e) => {
                    handleInputChange(e);
                  }}
                  pattern={field.pattern}
                  required={field.required}
                />
              );
            } else if (field.type === Types.SELECTION) {
              return (
                <Select
                  key={field.name}
                  name={field.name}
                  label={field.label}
                  selectedOption={formValues[field.name]}
                  options={field?.options}
                  onOptionSelect={(e) => {
                    if (field.name === "client") {
                      refetchDepartments();
                    }
                    handleInputChange(e);
                  }}
                  required={field.required}
                />
              );
            } else if (field.type === Types.DATE) {
              return (
                <DatePickerComponent
                  key={field.name}
                  label={field.label}
                  value={formValues[field.name]}
                  onDateChange={(date) => {
                    handleInputChange({
                      target: { name: field.name, value: date },
                    } as React.ChangeEvent<HTMLInputElement>);
                  }}
                />
              );
            }
          })}
          <SaveCancelButtons
            onCancel={onCancel}
            onSave={() => {
              if (formRef.current?.checkValidity()) editPallet();
            }}
          />
        </form>
      </div>
    </div>
  );
};

export default EditBancale;
