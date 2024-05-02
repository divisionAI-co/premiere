type SaveCancelButtonsProps = {
  onCancel: () => void;
  onSave: () => void;
};
const SaveCancelButtons: React.FC<SaveCancelButtonsProps> = ({
  onCancel,
  onSave,
}) => {
  return (
    <div className="flex flex-row gap-4 justify-end mt-4">
      <button
        className="px-8 h-fit border-2 border-blue text-blue rounded-full cursor-pointer"
        onClick={onCancel}
      >
        ANNULLA
      </button>
      <button
        className="px-8 h-fit border-2 border-blue text-blue rounded-full cursor-pointer"
        onClick={onSave}
      >
        SALVA
      </button>
    </div>
  );
};

export default SaveCancelButtons;
