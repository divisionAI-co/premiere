import React from "react";
import { OptionType } from "../../../enum";

interface CheckBoxOptionsProps {
  label: string;
  options: OptionType[];
  onBoxCheck: (val: OptionType | OptionType[]) => void;
  selectedValues: OptionType[];
  type?: "RADIO" | "CHECKBOX";
}

const CheckboxOptions: React.FC<CheckBoxOptionsProps> = ({
  label,
  type = "CHECKBOX",
  options,
  onBoxCheck,
  selectedValues = [],
}) => {
  const handleCheckboxChange = (option: OptionType) => {
    switch (type) {
      case "CHECKBOX": {
        let updatedCheckedItems = [...selectedValues];

        const foundIndex = updatedCheckedItems.findIndex(
          (item) => item?.value == option?.value
        );

        if (foundIndex === -1) {
          if (option?.shouldSelectAll) {
            updatedCheckedItems = options;
          } else {
            updatedCheckedItems.push(option);
            if (updatedCheckedItems.length == options.length) {
              const ind = updatedCheckedItems.findIndex(
                (item) => item.shouldSelectAll
              );
              if (ind === -1) {
                updatedCheckedItems = options;
              }
            }
          }
        } else {
          if (option?.shouldSelectAll) {
            updatedCheckedItems = [];
          } else {
            updatedCheckedItems.splice(foundIndex, 1);
            // If not all the options are there then deselect 'Select All' option
            if (updatedCheckedItems.length !== options.length) {
              const ind = updatedCheckedItems.findIndex(
                (item) => item.shouldSelectAll
              );
              if (ind != -1) {
                updatedCheckedItems.splice(ind, 1);
              }
            }
          }
        }

        onBoxCheck(updatedCheckedItems);
        break;
      }
      case "RADIO": {
        const updatedCheckedItems = [];

        updatedCheckedItems.push(option);

        onBoxCheck(updatedCheckedItems);
        break;
      }
    }
  };

  return (
    <div className="w-full flex flex-col items-start">
      <h2 className="font-semibold">{label}</h2>
      {options?.map((option) => (
        <div key={option.value + option.label}>
          <input
            key={option.value}
            type={type === "RADIO" ? "radio" : "checkbox"}
            id={option.value}
            checked={
              Array.isArray(selectedValues) &&
              selectedValues &&
              selectedValues?.findIndex((item) => item?.value == option.value) !=
                -1
            }
            onChange={() => handleCheckboxChange(option)}
          />
          <label className="ml-4" htmlFor={option.value + option.label}>
            {option.label}
          </label>
        </div>
      ))}
    </div>
  );
};

export default CheckboxOptions;
