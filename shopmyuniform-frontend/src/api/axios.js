import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 45000,
});

let token;
let account;
let pending;
export function setSession(data) {
  token = data?.token;
  account = data?.user?._id;
}

export function refresh() {
  if (!pending) {
    pending = api
      .post("/auth/refresh", {})
      .then(({ data }) => {
        if (!data) {
          setSession(null);
          return null;
        }
        if (account && data.user._id !== account) throw new Error("Account changed");
        setSession(data);
        return data.user;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

api.interceptors.request.use((config) => {
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config;
    if (
      error.response?.status !== 401 ||
      !config ||
      config.retried ||
      !config.headers.Authorization ||
      (config.url.startsWith("/auth/") && config.url !== "/auth/me")
    )
      throw error;
    config.retried = true;
    try {
      if (!(await refresh())) throw new Error("Session ended");
    } catch {
      setSession(null);
      window.location.replace("/login");
      throw error;
    }
    return api(config);
  },
);
export default api;
