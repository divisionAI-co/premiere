type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

const Button = ({ label, onPress, disabled = false }: ButtonProps) => {
  return (
    <button
      className={`px-8 h-fit border rounded-full cursor-pointer ${
        disabled 
          ? 'border-gray-400 text-gray-400 cursor-not-allowed' 
          : 'border-blue text-blue hover:bg-blue hover:text-white'
      }`}
      onClick={disabled ? undefined : onPress}
      disabled={disabled}
    >
      {label}
    </button>
  );
};

export default Button;
