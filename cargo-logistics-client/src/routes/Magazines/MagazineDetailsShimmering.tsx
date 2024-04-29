import Skeleton from "react-loading-skeleton";

const MagazineDetailsShimmering = () => {
  return (
    <div className="w-full flex flex-col items-start justify-start my-8">
      <Skeleton
        count={4}
        inline
        baseColor={"#e6edf0"}
        width={120}
        height={30}
        className="mr-10 my-5"
      />

      <Skeleton
        count={1}
        inline
        baseColor={"#e6edf0"}
        width={300}
        height={35}
        className="mr-10 my-5"
      />

      <div className="w-full flex flex-row gap-4">
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={80}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={80}
            height={20}
            className="mb-2"
          />
        </div>
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={80}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={80}
            height={20}
            className="mb-2"
          />
        </div>
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={80}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={80}
            height={20}
            className="mb-2"
          />
        </div>
      </div>
    </div>
  );
};

export default MagazineDetailsShimmering;
