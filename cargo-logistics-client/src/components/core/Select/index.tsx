import { useEffect, useState } from "react";
import { OptionType } from "../../../enum";

interface SelectProps {
  name: string;
  label: string;
  options?: { label: string; value: string }[];
  selectedOption: { label: string; value: string; optionLabel?: string };
  onOptionSelect: (val: {
    target: {
      value: { label?: string; value: string; optionLabel?: string };
      name: string;
    };
  }) => void;
  disabled?: boolean;
  required?: boolean;
}

const Select = ({
  name,
  label,
  options,
  selectedOption,
  onOptionSelect,
  disabled,
  required,
}: SelectProps) => {
  const [internalOptions, setInternalOptions] = useState<OptionType[]>([]);

  useEffect(() => {
    const modifiedOptions = [
      {
        label: "Selezionare il valore",
        value: "",
      },
    ];
    if (options && Array.isArray(options)) {
      modifiedOptions?.push(...options);
    }
    setInternalOptions(modifiedOptions);
  }, [options]);

  return (
    <div className="flex flex-col w-full mt-2">
      <label className="text-start" htmlFor={name}>
        {label}
      </label>
      <select
        className="border-2 border-blue px-2 py-1 w-full"
        id="selectField"
        value={selectedOption?.value}
        required={required}
        onChange={(e) => {
          onOptionSelect({
            target: {
              name: name,
              value: {
                label: internalOptions?.find(
                  (item: OptionType) => item.value === e.target.value
                )?.label,
                value: e.target.value,
              },
            },
          });
        }}
        disabled={disabled}
      >
        {Array.isArray(internalOptions) &&
          internalOptions?.map((option: OptionType, index) => (
            <option
              key={`select_unique_${option.value}_${index}`}
              value={option.value}
              disabled = {option?.label === '----------------'}
            >
              {option.label}&nbsp;&nbsp;&nbsp;{option.optionalLabel}
            </option>
          ))}
      </select>
    </div>
  );
};

export default Select;
