import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { EmployeeProfileSummary } from "../views/EmployeeView";

type AuthState = {
  token: string;
  employeeId: string;
  profile: EmployeeProfileSummary;
  role?: string;
};

type AuthContextValue = {
  auth: AuthState | null;
  login: (username: string, password: string) => Promise<AuthState>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = "healthsynq-auth";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthState;
        if (parsed?.token && parsed?.employeeId) {
          setAuth({ ...parsed, role: parsed.role ?? "employee" });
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

    const contentType = response.headers.get("content-type") ?? "";
    let payload: unknown = null;

    if (contentType.includes("application/json")) {
      try {
        payload = await response.json();
      } catch (err) {
        console.warn("Failed to parse login JSON response", err);
      }
    } else {
      try {
        payload = await response.text();
      } catch (err) {
        console.warn("Failed to read login response body", err);
      }
    }

    if (!response.ok) {
      const detail =
        payload && typeof payload === "object" && "detail" in payload && payload.detail
          ? String((payload as Record<string, unknown>).detail)
          : null;

      if (response.status === 401) {
        throw new Error(detail ?? "Invalid username or password");
      }

      if (detail) {
        throw new Error(detail);
      }

      if (typeof payload === "string" && payload.trim().length > 0) {
        throw new Error(payload.trim());
      }

      throw new Error(`Login failed (status ${response.status}). Please try again.`);
    }

    if (!payload || typeof payload !== "object") {
      throw new Error("Login successful but response payload was unexpected.");
    }

    const data = payload as {
      access_token: string;
      employee_id: string;
      profile: EmployeeProfileSummary;
      role?: string;
    };
    const next: AuthState = {
      token: data.access_token,
      employeeId: data.employee_id,
      profile: data.profile,
  role: data.role ?? "employee",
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
    navigate("/employee", { replace: true });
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
