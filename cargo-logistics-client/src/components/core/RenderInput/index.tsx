import Input from "../Input";
import PasswordInput from "../PasswordInput";
import CheckboxOptions from "../CheckBoxOptions";
import Select from "../Select";
import DatePickerComponent from "../Datepicker";
import { OptionType } from "enum";

export enum FieldTypes {
  INPUT = "INPUT",
  CHECKBOX = "CHECKBOX",
  DIMENSION = "DIMENSION",
  SELECTION = "SELECTION",
  NUMBER = "NUMBER",
  DATE = "DATE",
}

const renderInput = ({
  fieldName: key,
  value,
  label,
  fieldType,
  handleInputChange,
  handleDimensionChange,
  options,
  isInputRadio,
  pattern,
  disabled,
  inputType,
  required
}: {
  fieldName: string;
  value: string | OptionType[];
  label: string;
  fieldType: FieldTypes;
  handleInputChange: (
    e: {
      target: { name: string; value: string | OptionType };
    },
    key?: number
  ) => void;
  handleDimensionChange?: (
    e: {
      target: { name: string; value: string | OptionType };
    },
    key?: number
  ) => void;
  options: OptionType[];
  isInputRadio: boolean;
  pattern: string;
  disabled?: boolean;
  inputType?: "number" | "text" | "password";
  required?: boolean;
}) => {
  switch (fieldType) {
    case FieldTypes.INPUT: {
      // Use PasswordInput for password fields
      if (inputType === "password") {
        return (
          <PasswordInput
            key={`${key}_password_input`}
            inputName={key}
            label={label}
            value={value as string}
            onChange={(e) => handleInputChange({
              target: {
                name: e.target.name,
                value: e.target.value
              }
            })}
            required={required}
          />
        );
      }
      
      // Default input for other types
      return (
        <Input
          key={`${key}_formValues_1`}
          inputName={key}
          type={inputType || "text"}
          label={label}
          value={value as string}
          onChange={handleInputChange}
          pattern={pattern}
          required={required}
        />
      );
    }
    case FieldTypes.NUMBER: {
      return (
        <Input
          key={`${key}_formValues_1`}
          inputName={key}
          type="number"
          label={label}
          value={value as string}
          onChange={handleInputChange}
          pattern={pattern}
          required={required}
        />
      );
    }
    case FieldTypes.CHECKBOX: {
      return (
        <CheckboxOptions
          key={`${key}_formValues_2`}
          label={label}
          options={options}
          selectedValues={Array.isArray(value) ? (value as OptionType[]) : []}
          type={isInputRadio ? "RADIO" : "CHECKBOX"}
          onBoxCheck={(val: OptionType) => {
            handleInputChange({
              target: {
                name: key,
                value: val,
              },
            });
          }}
        />
      );
    }
    case FieldTypes.DIMENSION: {
      return (
        <div className="flex flex-row gap-3">
          {[0, 1, 2].map((it) => {
            return (
              <div className="flex flex-row gap-3 items-end">
                <Input
                  key={`${key}_formValues_3`}
                  inputName={key}
                  type="number"
                  label={label}
                  value={value?.split("x")?.[it] as string}
                  onChange={(e) => {
                    handleDimensionChange?.(e, it);
                  }}
                />
                {it < 2 && "X"}
              </div>
            );
          })}
        </div>
      );
    }

    case FieldTypes.SELECTION: {
      return (
        <Select
          key={`${key}_formValues_3`}
          name={key}
          label={label}
          options={options}
          selectedOption={value}
          onOptionSelect={(val: OptionType) => {
            handleInputChange(val);
          }}
          disabled={disabled}
        />
      );
    }
    case FieldTypes.DATE: {
      return (
        <DatePickerComponent
          key={`${key}_formValues_4`}
          label={label}
          value={value as string}
          onDateChange={(date) => {
            handleInputChange({
              target: { name: key, value: date },
            });
          }}
        />
      );
    }
  }
};

export default renderInput;
