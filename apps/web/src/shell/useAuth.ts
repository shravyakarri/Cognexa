import { useCallback, useState } from "react";

const KEYS = {
  token: "cognexa_token",
  name: "cognexa_user_name",
  role: "cognexa_user_role",
} as const;

export interface AuthUser {
  fullName?: string;
  role?: string;
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(KEYS.token),
  );
  const [userName, setUserName] = useState<string>(
    () => localStorage.getItem(KEYS.name) || "Learner",
  );
  const [userRole, setUserRole] = useState<string>(
    () => localStorage.getItem(KEYS.role) || "STUDENT",
  );

  const login = useCallback((newToken: string, user: AuthUser) => {
    const name = user.fullName || "Learner";
    const role = user.role || "STUDENT";
    localStorage.setItem(KEYS.token, newToken);
    localStorage.setItem(KEYS.name, name);
    localStorage.setItem(KEYS.role, role);
    setToken(newToken);
    setUserName(name);
    setUserRole(role);
  }, []);

  // One place for sign-out. Later: also wipe offline data here
  // (clearUserOfflineData) BEFORE removing the token.
  const logout = useCallback(() => {
    localStorage.removeItem(KEYS.token);
    localStorage.removeItem(KEYS.name);
    localStorage.removeItem(KEYS.role);
    setToken(null);
    setUserRole("STUDENT");
  }, []);

  return { token, userName, userRole, login, logout };
}
