import React, { useEffect, useRef } from "react";
import { OptionType } from "../../../enum";
import CheckBox from "../Checkbox";

interface CheckBoxOptionsProps {
  label: string;
  options: OptionType[];
  onBoxCheck: (val: OptionType | OptionType[]) => void;
  selectedValues: OptionType[];
  type?: "RADIO" | "CHECKBOX";
  isRow?: boolean;
}

const CheckboxOptions: React.FC<CheckBoxOptionsProps> = ({
  label,
  type = "CHECKBOX",
  options,
  onBoxCheck,
  selectedValues = [],
  isRow,
}) => {
  useEffect(() => {
    if (options?.[0]?.value === "all") {
      // console.log("is it happening?")
      // onBoxCheck(options);
    }
  }, []);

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
            if (
              updatedCheckedItems.length == options.length ||
              (updatedCheckedItems.length == options.length - 1 &&
                options.find((item) => item.shouldSelectAll))
            ) {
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
    <div
      className={`${
        isRow ? "w-full" : "w-full flex flex-col items-start mt-2"
      }`}
    >
      <h2 className="font-semibold flex">{label}</h2>
      <div
        key="checkbox_key_1"
        className={`${isRow ? "grid grid-cols-4 grid-flow-row gap-4" : ""}`}
      >
        {options?.map((option) => (
          <>
            <div
              key={`unique_div_${option.value}`}
              className={isRow ? "w-full flex-grow" : "basis-1/4 my-2"}
            >
              <CheckBox
                key={`unique_key_${option.value}`}
                label={option.label}
                isChecked={
                  Array.isArray(selectedValues) &&
                  selectedValues &&
                  selectedValues?.findIndex(
                    (item) => item?.value == option.value
                  ) != -1
                }
                onClick={() => {
                  handleCheckboxChange(option);
                }}
              />
            </div>
          </>
        ))}
      </div>
    </div>
  );
};

export default CheckboxOptions;
