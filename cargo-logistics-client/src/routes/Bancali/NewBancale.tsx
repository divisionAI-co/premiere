import { enqueueSnackbar } from "notistack";
import Input from "../../components/core/Input";
import Select from "../../components/core/Select";
import SaveCancelButtons from "../../components/SaveCancelButtons";
import { MagazineType } from "../Magazines";
import useNewBancale, { Types } from "./useNewBancale";

const NewBancale = ({
  magazines,
  onSave,
}: {
  magazines: MagazineType[];
  onSave: () => void;
}) => {
  const { fields, formValues, handleInputChange, addPallet } = useNewBancale({
    magazines,
    onSave,
    enqueueSnackbar,
  });

  return (
    <div className="mb-20">
      <h2 className="text-lg font-bold">Nuovo Bancale</h2>

      <img src="" alt="" />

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
                onChange={handleInputChange}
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
                onOptionSelect={handleInputChange}
              />
            );
          }
        })}

        {/* Buttons */}
        <SaveCancelButtons onCancel={() => {}} onSave={addPallet} />
      </div>
    </div>
  );
};

export default NewBancale;
