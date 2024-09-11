import { enqueueSnackbar } from "notistack";
import Input from "../../components/core/Input";
import Select from "../../components/core/Select";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { MagazineType } from "../Magazines";
import useNewBancale, { Types } from "./useNewBancale";
import DatePickerComponent from "../../components/core/Datepicker";
import FilesInput from "../../components/core/FilesInput";
import { createRef } from "react";

const NewBancale = ({
  magazines,
  onSave,
  onCancel,
}: {
  magazines: MagazineType[];
  onSave: () => void;
  onCancel: () => void;
}) => {
  const {
    fields,
    formValues,
    handleInputChange,
    addPallet,
    handleFilesChanges,
    refetchDepartments,
  } = useNewBancale({
    magazines,
    onSave,
    enqueueSnackbar,
  });
  const formRef = createRef<HTMLFormElement>();

  return (
    <div className="mb-20">
      <h2 className="border-b-2 justify-center border-gray text-lg mb-4 flex flex-row font-bold h-[35px]">
        Nuovo Bancale
      </h2>
      <FilesInput onFilesChange={handleFilesChanges} />

      <div className="flex flex-col gap-4 min-w-[300px]">
        <form
          action="#"
          ref={formRef}
          onSubmit={(event) => event.preventDefault()}
        >
          {fields.map((field) => {
            if (field.label === "DIVIDER") {
              return (
                <div
                  key={field.name}
                  className="border-b-2 border-gray-600 my-2"
                >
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
                  onBlur={field.onBlur}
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
                      setTimeout(() => {
                        refetchDepartments();
                      }, 100);
                    }
                    handleInputChange(e);
                  }}
                  disabled={
                    field?.dependsOn && !formValues[field?.dependsOn]?.value
                  }
                  required={field.required}
                />
              );
            } else if (field.type === Types.DATE) {
              return (
                <DatePickerComponent
                  key={field.name}
                  label={field.label}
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
              if (formRef.current?.checkValidity()) {
                addPallet();
                // onSave();
              }
            }}
          />
        </form>
      </div>
    </div>
  );
};

export default NewBancale;