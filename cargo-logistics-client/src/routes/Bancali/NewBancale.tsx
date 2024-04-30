import { enqueueSnackbar } from "notistack";
import Input from "../../components/core/Input";
import Select from "../../components/core/Select";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { MagazineType } from "../Magazines";
import useNewBancale, { Types } from "./useNewBancale";
import DatePickerComponent from "../../components/core/Datepicker";
import FilesInput from "../../components/core/FilesInput";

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
  } = useNewBancale({
    magazines,
    onSave,
    enqueueSnackbar,
  });

  const hideMqField = () => {
    const labelElement = document.querySelector(`label[for="mq"]`);
    const inputElement = document.querySelector('input[name="mq"]');

    if (inputElement && labelElement) {
      inputElement.style.display = "none";
      inputElement.value = 2;
      labelElement.style.display = "none";
    }
  };
  const showMqField = () => {
    const labelElement = document.querySelector(`label[for="mq"]`);
    const inputElement = document.querySelector('input[name="mq"]');

    if (inputElement && labelElement) {
      inputElement.style.display = "block";
      labelElement.style.display = "block";
    }
  };
  return (
    <div className="mb-20">
      <h2 className="text-lg font-bold">Nuovo Bancale</h2>
      <FilesInput onFilesChange={handleFilesChanges} />

      <div className="flex flex-col gap-4 min-w-[300px]">
        {fields.map((field) => {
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
                  handleInputChange(e);
                  if (field.name === "dimension") {
                    if (e.target.value.value === "STANDARD") {
                      hideMqField();
                    } else {
                      showMqField();
                    }
                  }
                }}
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
            addPallet();
            onSave();
          }}
        />
      </div>
    </div>
  );
};

export default NewBancale;
