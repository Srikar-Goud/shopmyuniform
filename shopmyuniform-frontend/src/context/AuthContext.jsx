import { createContext, useContext, useEffect, useState } from "react";
import api, { refresh, setSession } from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem("smu_user");
    localStorage.removeItem("smu_token");
    refresh()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, payload) => {
    const { data } = await api.post(path, payload);
    setSession(data);
    setUser(data.user);
    return data.user;
  };
  const login = (email, password) => authenticate("/auth/login", { email, password });
  const register = (payload) => authenticate("/auth/register", payload);
  const updateProfile = async (payload) => {
    const { data } = await api.put("/auth/me", payload);
    setUser(data.user);
    return data.user;
  };
  const logout = async () => {
    await api.post("/auth/logout", {});
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        guest: () => authenticate("/auth/guest", {}),
        user,
        loading,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
