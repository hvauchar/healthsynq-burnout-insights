import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { EmployeeProfileSummary } from "../views/EmployeeView";

type AuthState = {
  token: string;
  employeeId: string;
  profile: EmployeeProfileSummary;
};

type AuthContextValue = {
  auth: AuthState | null;
  login: (username: string, password: string) => Promise<AuthState>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = "calmpulse-auth";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthState;
        if (parsed?.token && parsed?.employeeId) {
          setAuth(parsed);
        }
      } catch (err) {
        console.error("Failed to parse stored auth state", err);
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  const login = async (username: string, password: string): Promise<AuthState> => {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Invalid username or password");
      }
      throw new Error("Login failed. Please try again.");
    }

    const data = await response.json();
    const next: AuthState = {
      token: data.access_token,
      employeeId: data.employee_id,
      profile: data.profile,
    };
    setAuth(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  };

  const logout = async (): Promise<void> => {
    if (auth) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${auth.token}`,
          },
        });
      } catch (err) {
        console.warn("Logout request failed", err);
      }
    }
    setAuth(null);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(() => ({ auth, login, logout }), [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
