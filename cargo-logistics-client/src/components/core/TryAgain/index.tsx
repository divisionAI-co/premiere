import React from "react";
import ReloadIcon from "../../../assets/Reload.svg";

const TryAgain = ({ retryFn }: { retryFn: () => void }) => {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center">
      <p className="font-bold text-[#ec2323]">Something went wrong!</p>
      <div className="flex flex-row gap-1 items-center">
        <button
          onClick={() => {
            retryFn();
          }}
          className="text-[#ec2323]"
        >
          Retry
        </button>
        <img src={ReloadIcon} alt="" className="h-3" />
      </div>
    </div>
  );
};

export default TryAgain;
