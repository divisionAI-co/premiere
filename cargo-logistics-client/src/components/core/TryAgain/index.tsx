import ReloadIcon from "../../../assets/Reload.svg";

const TryAgain = ({ retryFn }: { retryFn: () => void }) => {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center">
      <p className="font-bold text-[#ec2323]">Qualcosa è andato storto!</p>
      <div className="flex flex-row gap-1 items-center">
        <button
          onClick={() => {
            retryFn();
          }}
          className="text-[#ec2323] cursor-pointer"
        >
          Retry
        </button>
        <img src={ReloadIcon} alt="" className="h-3" crossOrigin=''/>
      </div>
    </div>
  );
};

export default TryAgain;
