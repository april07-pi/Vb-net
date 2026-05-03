import axios from "axios";

const api = axios.create({
  baseURL: `${process.env.REACT_APP_BACKEND_URL}/api`,
  timeout: 15000,
});

const TOKEN_KEY = "kodemamas_token";

if (typeof window !== "undefined") {
  const storedToken = localStorage.getItem(TOKEN_KEY);
  if (storedToken) {
    api.defaults.headers.common.Authorization = `Bearer ${storedToken}`;
  }
}

export const applyAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const statusCode = error.response?.status;

    if (statusCode === 401 && !originalRequest._retry && typeof window !== "undefined") {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        originalRequest._retry = true;
        originalRequest.headers = {
          ...(originalRequest.headers || {}),
          Authorization: `Bearer ${token}`,
        };
        return api.request(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
