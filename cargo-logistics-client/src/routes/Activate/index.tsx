import { useState } from "react";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import Input from "../../components/core/Input";
import Button from "../../components/core/Button";
import Logo from "../../assets/Logo.png";

const Activate = () => {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  const navigate = useNavigate();

  // Client-side password validation
  const validatePasswordClient = (password: string): string[] => {
    const errors: string[] = [];

    if (password.length < 12) {
      errors.push("Password must be at least 12 characters long");
    }

    if (!/[A-Z]/.test(password)) {
      errors.push("Must include at least one uppercase letter");
    }

    if (!/[a-z]/.test(password)) {
      errors.push("Must include at least one lowercase letter");
    }

    if (!/\d/.test(password)) {
      errors.push("Must include at least one digit");
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)) {
      errors.push("Must include at least one special character");
    }

    // Check for common passwords
    const passwordLower = password.toLowerCase();
    const commonPasswords = [
      'password', 'welcome', 'bienvenue', 'admin', 'qwerty', '123456',
      'premiere', 'company', 'system', 'letmein', 'monkey', 'dragon',
      'superman', 'batman', 'master', 'passw0rd', 'p@ssword'
    ];
    if (commonPasswords.some(common => passwordLower.includes(common))) {
      errors.push("Password contains forbidden words");
    }

    return errors;
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    setPasswordErrors(validatePasswordClient(newPassword));
  };

  const { mutate, error } = useMutation({
    mutationKey: ["password"],
    mutationFn: async () => {
      const res = await axios.post(`${process.env.REACT_URI}/api/activate`, {
        confirmationToken: token,
        password,
      });

      if (res.status.toString().startsWith("2")) {
        navigate("/login");
      }
      return res;
    },
  });

  const isPasswordValid = passwordErrors.length === 0 && password.length > 0;

  return (
    <div className="flex flex-col gap-8 w-full justify-center items-center align-middle">
      <div className="w-full flex justify-center align-middle border-b-2 border-blue">
        <img src={Logo} alt="" style={{ width: 307 }} />
      </div>
      <div className="login-container w-fit">
        <div className="mb-4">
          <h2 className="text-lg font-semibold mb-2">Password Requirements:</h2>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Minimum 12 characters</li>
            <li>• At least one uppercase letter</li>
            <li>• At least one lowercase letter</li>
            <li>• At least one digit</li>
            <li>• At least one special character</li>
            <li>• No common passwords (password, welcome, etc.)</li>
          </ul>
        </div>
        
        <Input
          label={"Inserisci la password che vuoi utilizzare"}
          inputName={"password"}
          type="password"
          value={password}
          onChange={handlePasswordChange}
        />
        
        {passwordErrors.length > 0 && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
            <ul className="text-sm text-red-600 space-y-1">
              {passwordErrors.map((error, index) => (
                <li key={index}>• {error}</li>
              ))}
            </ul>
          </div>
        )}
        
        <div className="mt-4 flex flex-row justify-end">
          <Button
            label="Confirm"
            onPress={() => {
              if (isPasswordValid) {
                mutate();
              }
            }}
            disabled={!isPasswordValid}
          />
        </div>
      </div>
      <p className="text-red-500">{(error as any)?.response?.data || (error as Error)?.message}</p>
    </div>
  );
};

export default Activate;
