type SaveCancelButtonsProps = {
  onCancel: () => void;
  onSave: () => void;
  cancelLabel?: string;
  proceedLabel?: string;
  isCancelShown?: boolean;
  align?: 'end' | 'start'
};

const SaveCancelButtons: React.FC<SaveCancelButtonsProps> = ({
  onCancel,
  onSave,
  proceedLabel = 'SALVA',
  cancelLabel = 'ANNULLA',
  isCancelShown = true,
  align = 'end'
}) => {
  return (
    <div className={`flex flex-row gap-4 justify-${align} mt-4`}>
      {
        isCancelShown? 
        <button
          className="px-8 h-fit border-2 border-blue text-blue rounded-full cursor-pointer"
          onClick={onCancel}
        >
          {cancelLabel}
        </button> : null
      }
      <button
        className="px-8 h-fit border-2 border-blue text-blue rounded-full cursor-pointer"
        onClick={onSave}
      >
        {proceedLabel}
      </button>
    </div>
  );
};

export default SaveCancelButtons;
