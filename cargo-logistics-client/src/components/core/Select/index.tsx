import { useEffect, useState } from "react";
import { OptionType } from "../../../enum";

interface SelectProps {
  name: string;
  label: string;
  options?: { label: string; value: string }[];
  selectedOption: { label: string; value: string };
  onOptionSelect: (val: {
    target: { value: { label?: string; value: string }; name: string };
  }) => void;
}

const Select = ({
  name,
  label,
  options,
  selectedOption,
  onOptionSelect,
}: SelectProps) => {
  const [internalOptions, setInternalOptions] = useState<OptionType[]>([]);

  useEffect(() => {
    const modifiedOptions = options || [];
    modifiedOptions.push({
      label: "",
      value: "",
    });
    setInternalOptions(modifiedOptions);
  }, [options]);

  return (
    <div className="flex flex-col w-full">
      <label className="text-start" htmlFor={name}>
        {label}
      </label>
      <select
        className="border-2 border-blue px-2 py-1 w-full"
        id="selectField"
        value={selectedOption?.value}
        onChange={(e) => {
          console.log(e.target.value, "value");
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
      >
        {Array.isArray(internalOptions) &&
          internalOptions?.map((option: OptionType) => (
            <option key={`select_unique_${option.value}`} value={option.value}>
              {option.label}
            </option>
          ))}
      </select>
    </div>
  );
};

export default Select;
