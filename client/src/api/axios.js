import axios from "axios";

const instance = axios.create({
  baseURL: "http://localhost:4000/api",
});

// Attach token for protected routes
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      };
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Log API errors for debugging
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const data = error?.response?.data;
    console.error("API Error:", { status, data, message: error?.message });
    return Promise.reject(error);
  }
);

export default instance;