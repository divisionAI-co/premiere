import React, { useContext, useState } from "react";
import Input from "../../components/core/Input";
import Logo from "../../assets/Logo.png";
import Button from "../../components/core/Button";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Context } from "../../context";
import { jwtDecode } from "jwt-decode";

const Login = ({
  setIsAuthenticated,
}: {
  setIsAuthenticated: (val: boolean) => void;
}) => {
  const [inputs, setInputs] = useState({
    name: "",
    password: "",
  });
  const [errorMessage, setErrorMessage] = useState("");

  const { changeUserData } = useContext(Context);

  const navigate = useNavigate();

  const { mutate } = useMutation({
    mutationFn: (userLoginDetails) => {
      axios
        .post(
          `${process.env.REACT_URI}/api/authenticate`,
          {
            ...userLoginDetails,
          },
          {
            headers: {
              bypass_token: true,
            },
          }
        )
        .then((res) => {
          const { userName, userRole, userId } = jwtDecode<{
            userName: string;
            userRole: string;
            userId: string;
          }>(res.data.token);

          changeUserData({
            name: userName,
            role: userRole,
            id: userId,
            token: res.data.token,
          });

          localStorage.setItem("access_token", res.data.token);

          setIsAuthenticated(true);

          navigate("/magazzini");
          return res.data.token;
        })
        .catch((e) => {
          setErrorMessage(e.message);
        });
    },
  });

  const inputNames = {
    name: "Name",
    password: "Password",
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    switch (e.target.name) {
      case inputNames.name: {
        setInputs({ ...inputs, [inputNames.name]: e.target.value });
        break;
      }
      case inputNames.password: {
        setInputs({ ...inputs, [inputNames.password]: e.target.value });
      }
    }
  };

  const handleLogin = () => {
    mutate({
      username: inputs[inputNames.name],
      password: inputs[inputNames.password],
    });
  };

  return (
    <div className="flex flex-col gap-8 w-full justify-center items-center align-middle">
      <div className="w-full flex justify-center align-middle border-b-2 border-blue">
        <img src={Logo} alt="" style={{ width: 307 }} />
      </div>
      <div className="login-container w-fit">
        <Input
          label={inputNames.name}
          inputName={inputNames.name}
          type="text"
          value={inputs[inputNames.name]}
          onChange={handleInputChange}
        />
        <Input
          label={inputNames.password}
          inputName={inputNames.password}
          type="password"
          value={inputs[inputNames.password]}
          onChange={handleInputChange}
        />
        <div className="mt-4 flex flex-row justify-end">
          <Button
            label="OK"
            onPress={() => {
              handleLogin();
            }}
          />
        </div>
      </div>
      {errorMessage}
    </div>
  );
};

export default Login;
