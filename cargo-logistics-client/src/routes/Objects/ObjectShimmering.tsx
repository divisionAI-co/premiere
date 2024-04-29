/* eslint-disable @typescript-eslint/no-unused-vars */
import Skeleton from "react-loading-skeleton";

const ObjectShimmering = () => {
  return (
    <div className="w-full flex flex-col items-start justify-start my-8">
      <Skeleton
        count={1}
        inline
        baseColor={"#e6edf0"}
        width={100}
        height={35}
        className="mr-10 my-5"
      />

      <div className="flex flex-row w-full justify-between">
        <Skeleton
          count={1}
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
      </div>

      {/* eslint-disable-next-line @typescript-eslint/no-unused-vars */}
      {[1, 2].map((_) => {
        return (
          <div className="flex flex-row gap-4">
            <Skeleton
              count={1}
              baseColor={"#e6edf0"}
              width={200}
              height={200}
              className="mr-10 my-5"
            />
            <div>
              <Skeleton
                count={1}
                baseColor={"#e6edf0"}
                width={500}
                height={35}
                className="mr-10 my-5"
              />
              {[1, 2].map((_) => {
                return (
                  <div className="w-full flex flex-row gap-5">
                    {[1, 2, 3, 4, 5].map((_) => {
                      return (
                        <Skeleton
                          count={1}
                          baseColor={"#e6edf0"}
                          width={100}
                          height={35}
                          className="mr-10 my-5"
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ObjectShimmering;
