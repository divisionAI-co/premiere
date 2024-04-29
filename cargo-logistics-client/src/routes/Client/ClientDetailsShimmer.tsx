import Skeleton from "react-loading-skeleton";

const ClientDetailsShimmer = () => {
  return (
    <div className="w-full flex flex-col items-start justify-start my-8">
      <Skeleton
        count={5}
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
        width={100}
        height={35}
        className="mr-10 my-5"
      />

      <div className="w-full flex flex-row justify-between">
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="my-1"
          />
        </div>
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="my-1"
          />
        </div>
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="mt-7 mb-5"
          />
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={150}
            height={30}
            className="my-1"
          />
        </div>
      </div>
    </div>
  );
};

export default ClientDetailsShimmer;
