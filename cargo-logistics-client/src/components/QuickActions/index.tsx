import React, { useState } from "react";

export type ActionsTypes = {
  label: string;
  onClick: () => void;
};

type QuickActionsProps = {
  actions: ActionsTypes[] | undefined;
};

const QuickActions: React.FC<QuickActionsProps> = ({ actions }) => {
  const [clickedActionInd, setClickedActionInd] = useState<
    undefined | number
  >();

  return (
    <div className="flex flex-row gap-2 my-18 justify-start">
      {actions?.map((action, ind) => {
        return (
          <div key={`quick_actions_${ind}`} className="flex flex-row justify-between gap-2">
            <div
              key={`actions_${ind}`}
              onClick={() => {
                setClickedActionInd(ind);
                action?.onClick();
              }}
              className={`${
                clickedActionInd === ind ? "text-gray-500" : "text-blue"
              } cursor-pointer flex items-center`}
            >
              {action?.label}
            </div>
            {ind < actions.length - 1 && (
              <div className="border-r-2 border-blue"></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default QuickActions;
