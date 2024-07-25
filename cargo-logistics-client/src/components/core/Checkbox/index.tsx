import CheckedIcon from "../../../assets/RadioActive.svg";
import CheckBoxIcon from "../../../assets/checkbox.svg";

type CheckBoxType = {
  isChecked: boolean;
  label: string;
  onClick: () => void;
};

const CheckBox = ({ isChecked, label, onClick }: CheckBoxType) => {
  return (
    <div
      className="flex flex-wrap justify-center md:justify-start"
      onClick={() => onClick()}
    >
      <img
        src={isChecked ? CheckedIcon : CheckBoxIcon}
        crossOrigin=""
        alt="check-box"
        className="w-[16px] md:w-[22px]"
      />
      <em className="ml-2 text-[12px] md:text-md lg:text-lg ">{label}</em>
    </div>
  );
};

export default CheckBox;
