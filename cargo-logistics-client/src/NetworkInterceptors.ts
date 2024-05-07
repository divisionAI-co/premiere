import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

// Add a request interceptor
axios.interceptors.request.use(
  async (config: AxiosRequestConfig) => {
    // Do something before request is sent
    // For example, you can add headers here
    const token = await localStorage.getItem("access_token");

    if (token && !config.headers["bypass_token"])
      config.headers["Authorization"] = `Bearer ${token}`;
    return config;
  },
  function (error) {
    // Do something with request error
    return Promise.reject(error);
  }
);

// Add a response interceptor
axios.interceptors.response.use(
  function (response: AxiosResponse) {
    // Do something with response data
    if (response.status === 403) {
      localStorage.removeItem("access_token");
      window.location.href = "/login";
    }

    if (response.status === 413) {
      response.data = "Error: File is too large!";
    }
    return response;
  },
  function (error) {
    if (error.response.status === 403) {
      localStorage.removeItem("access_token");
      window.location.href = "/login";
    }

    if (error.response.status === 413) {
      return Promise.reject({ message: "File is too large!" });
    }
    // Do something with response error
    return Promise.reject(error);
  }
);

export default axios;
