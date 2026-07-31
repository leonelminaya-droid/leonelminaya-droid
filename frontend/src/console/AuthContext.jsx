import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api, { getToken, setToken, clearToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null=checking, false=anon, obj=auth
  const [error, setError] = useState("");

  const bootstrap = useCallback(async () => {
    if (!getToken()) {
      setUser(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      clearToken();
      setUser(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (usuario, password) => {
    setError("");
    try {
      const { data } = await api.post("/auth/login", { usuario, password });
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch (e) {
      const d = e?.response?.data?.detail;
      setError(typeof d === "string" ? d : "No se pudo iniciar sesión");
      return false;
    }
  };

  const logout = () => {
    clearToken();
    setUser(false);
  };

  return (
    <AuthContext.Provider value={{ user, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
