/* eslint-disable @typescript-eslint/no-unused-vars */
import Skeleton from "react-loading-skeleton";

const ObjectDetailsShimmering = () => {
  return (
    <div className="w-full flex flex-col items-start justify-start my-8">
      <Skeleton
        count={2}
        inline
        baseColor={"#e6edf0"}
        width={300}
        height={35}
        className="mr-10 my-5"
      />

      <Skeleton
        count={1}
        baseColor={"#e6edf0"}
        width={300}
        height={35}
        className="mr-10 my-5"
      />

      {/* eslint-disable-next-line @typescript-eslint/no-unused-vars */}

      <div className="flex flex-row gap-5 items-center justify-center">
        {/* Left column */}
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={100}
            height={35}
            className="mr-10 my-5"
          />

          <div className="flex flew-row gap-4">
            {/* images */}
            <div>
              <Skeleton
                count={2}
                inline
                baseColor={"#e6edf0"}
                width={100}
                height={100}
                className="mr-10 my-5"
              />
            </div>

            <div>
              <Skeleton
                count={3}
                baseColor={"#e6edf0"}
                width={300}
                height={35}
                className="mr-10 my-5"
              />
            </div>
          </div>
          <Skeleton
            count={5}
            baseColor={"#e6edf0"}
            width={650}
            height={35}
            className="mr-10 my-5"
          />
        </div>
        {/* Right column */}
        <div>
          <Skeleton
            count={1}
            baseColor={"#e6edf0"}
            width={100}
            height={35}
            className="mr-10 my-5"
          />

          <div className="gap-4">
            {/* images */}
            <div>
              <Skeleton
                count={2}
                inline
                baseColor={"#e6edf0"}
                width={100}
                height={100}
                className="mr-10 my-5"
              />
            </div>

            <div>
              <Skeleton
                count={5}
                baseColor={"#e6edf0"}
                width={300}
                height={35}
                className="mr-10 my-5"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetailsShimmering;
