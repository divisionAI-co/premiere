import React, { useState } from "react";

export type ActionsTypes = {
  label: string;
  onClick: () => void;
};

type QuickActionsProps = {
  actions: ActionsTypes[] | undefined;
  hasBorderBottom?: boolean;
};

const QuickActions: React.FC<QuickActionsProps> = ({ actions, hasBorderBottom = true }) => {
  const [clickedActionInd, setClickedActionInd] = useState<
    undefined | number
  >();

  return (
    <div className={`flex flex-row gap-2 justify-start ${hasBorderBottom? 'border-b-2 border-blue my-18': ''}`}>
      <div className={`flex flex-row gap-2 ${hasBorderBottom? 'ml-xl': '' }`}>
          {actions?.map((action, ind) => {
            return (
              <div key={`quick_actions_${ind}`}
                className={`flex flex-row justify-between gap-2 ${hasBorderBottom ? 'my-2' : ''}`}>
                <div
                  key={`actions_${ind}`}
                  onClick={() => {
                    setClickedActionInd(ind);
                    action?.onClick();
                  }}
                  className={`${
                    clickedActionInd === ind ? "text-red-500 font-bold" : "text-blue"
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
    </div>
  );
};

export default QuickActions;
