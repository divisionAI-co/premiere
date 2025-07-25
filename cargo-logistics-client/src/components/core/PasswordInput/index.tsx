import React, { useState } from "react";
import Input from "../Input";
import Button from "../Button";

type PasswordInputProps = {
  inputName: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  showRequirements?: boolean;
  showGenerateButton?: boolean;
};

const PasswordInput = ({ 
  inputName, 
  label, 
  value, 
  onChange, 
  required = false,
  showRequirements = true,
  showGenerateButton = true
}: PasswordInputProps) => {
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  // Generate a secure password that meets all requirements
  const generateSecurePassword = (): string => {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    // Ensure we have at least one character from each required category
    let password = '';
    password += uppercase[Math.floor(Math.random() * uppercase.length)]; // 1 uppercase
    password += lowercase[Math.floor(Math.random() * lowercase.length)]; // 1 lowercase
    password += digits[Math.floor(Math.random() * digits.length)]; // 1 digit
    password += specialChars[Math.floor(Math.random() * specialChars.length)]; // 1 special
    
    // Fill the rest to make it at least 12 characters
    const allChars = uppercase + lowercase + digits + specialChars;
    for (let i = 4; i < 14; i++) { // Make it 14 characters total
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }
    
    // Shuffle the password to avoid predictable patterns
    return password.split('').sort(() => Math.random() - 0.5).join('');
  };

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
    setPasswordErrors(validatePasswordClient(newPassword));
    onChange(e);
  };

  const handleGeneratePassword = () => {
    const newPassword = generateSecurePassword();
    const fakeEvent = {
      target: {
        name: inputName,
        value: newPassword
      }
    } as React.ChangeEvent<HTMLInputElement>;
    
    setPasswordErrors(validatePasswordClient(newPassword));
    onChange(fakeEvent);
  };

  return (
    <div className="mb-4">
      {showRequirements && (
        <div className="mb-4">
          <h3 className="text-sm font-semibold mb-2">Password Requirements:</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• Minimum 12 characters</li>
            <li>• At least one uppercase letter</li>
            <li>• At least one lowercase letter</li>
            <li>• At least one digit</li>
            <li>• At least one special character</li>
            <li>• No common passwords (password, welcome, etc.)</li>
          </ul>
        </div>
      )}
      
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <Input
            inputName={inputName}
            type="password"
            label={label}
            value={value}
            onChange={handlePasswordChange}
            required={required}
          />
        </div>
        {showGenerateButton && (
          <div className="pb-1">
            <Button
              label="Generate"
              onPress={handleGeneratePassword}
            />
          </div>
        )}
      </div>
      
      {passwordErrors.length > 0 && value.length > 0 && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
          <ul className="text-sm text-red-600 space-y-1">
            {passwordErrors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default PasswordInput; 