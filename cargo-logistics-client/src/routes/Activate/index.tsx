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

  const navigate = useNavigate();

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

  return (
    <div className="flex flex-col gap-8 w-full justify-center items-center align-middle">
      <div className="w-full flex justify-center align-middle border-b-2 border-blue">
        <img src={Logo} alt="" style={{ width: 307 }} />
      </div>
      <div className="login-container w-fit">
        <Input
          label={"Inserisci la password che vuoi utilizzare"}
          inputName={"password"}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="mt-4 flex flex-row justify-end">
          <Button
            label="Confirm"
            onPress={() => {
              mutate();
            }}
          />
        </div>
      </div>
      <p className="text-red-500">{error?.response?.data}</p>
    </div>
  );
};

export default Activate;
