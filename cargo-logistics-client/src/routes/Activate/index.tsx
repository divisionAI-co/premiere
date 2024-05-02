import { useState } from "react";
import axios from "axios";
import { useMutation } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import Input from "../../components/core/Input";
import Button from "../../components/core/Button";

const Activate = () => {
  const { token } = useParams();
  const [password, setPassword] = useState("");

  const { mutate } = useMutation({
    mutationKey: ["password"],
    mutationFn: async () => {
      const res = await axios.post(`${process.env.REACT_URI}/api/activate`, {
        confirmationToken: token,
        password,
      });

      return res;
    },
  });

  return (
    <div>
      <Input
        label={"password"}
        inputName={"password"}
        type="text"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button label="Confirm" onPress={mutate} />
    </div>
  );
};

export default Activate;
