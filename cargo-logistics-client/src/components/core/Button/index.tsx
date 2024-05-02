type ButtonProps = {
  label: string;
  onPress: () => void;
};
const Button = ({ label, onPress }: ButtonProps) => {
  return (
    <button
      className="px-8 h-fit border border-blue text-blue rounded-full cursor-pointer"
      onClick={onPress}
    >
      {label}
    </button>
  );
};

export default Button;
