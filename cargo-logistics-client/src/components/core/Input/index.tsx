import React, { useEffect } from "react";

type InputProps = {
  inputName: string;
  type: "text" | "password" | "number";
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  pattern?: string;
  required?: boolean;
};

const Input = ({
  inputName,
  type,
  label,
  value,
  onChange,
  pattern,
  ...rest
}: InputProps) => {
  useEffect(() => {
    if (!pattern) {
      return;
    }
    const reg = new RegExp(pattern);

    if (!reg.test(value)) {
      onChange({
        // @ts-expect-error-error
        target: {
          name: inputName,
          value: value?.slice(0, -1),
        },
      });
    }
  }, [value]);

  return (
    <div className="w-full flex flex-col justify-center items-center mt-4">
      <div className="flex flex-col items-start w-full">
        <label className="text-base" htmlFor={inputName}>
          {label ?? inputName}
        </label>
        <input
          id={inputName}
          name={inputName}
          type={type}
          value={value || ""}
          onChange={onChange}
          className="border border-blue px-2 py-1 w-full"
          pattern={pattern}
          title="Please enter exactly 2 alphanumeric characters"
          {...rest}
        />
      </div>
    </div>
  );
};

export default Input;
