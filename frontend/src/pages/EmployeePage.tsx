import { FormEvent, useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { EmployeeView, EngagementResponse, StressResponse } from "../views/EmployeeView";

const DEEP_WORK_WINDOWS = [
  { slot: "09:00 - 11:00", label: "Focus block" },
  { slot: "13:30 - 15:00", label: "Code review" },
  { slot: "20:00", label: "Digital sunset" },
];

export function EmployeePage() {
  const { auth, login } = useAuth();
  const [stress, setStress] = useState<StressResponse | undefined>();
  const [engagement, setEngagement] = useState<EngagementResponse | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginPending, setLoginPending] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!auth) {
      setStress(undefined);
      setEngagement(undefined);
      setError(null);
      return;
    }

    const token = auth.token;

    async function loadEmployeeDetails() {
      try {
        setLoading(true);
        setError(null);
        const [stressRes, engagementRes] = await Promise.all([
          fetch("/api/me/stress", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch("/api/me/recommendations", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        if (!stressRes.ok) {
          throw new Error(`Stress request failed: ${stressRes.status}`);
        }
        if (!engagementRes.ok) {
          throw new Error(`Recommendations request failed: ${engagementRes.status}`);
        }

        const stressJson: StressResponse = await stressRes.json();
        const engagementJson: EngagementResponse = await engagementRes.json();
        setStress(stressJson);
        setEngagement(engagementJson);
      } catch (err) {
        console.error(err);
        setError("Unable to load employee data.");
        setStress(undefined);
        setEngagement(undefined);
      } finally {
        setLoading(false);
      }
    }

    loadEmployeeDetails();
  }, [auth]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    setLoginPending(true);
    try {
      await login(username.trim(), password);
      setUsername("");
      setPassword("");
    } catch (err) {
      if (err instanceof Error) {
        setLoginError(err.message);
      } else {
        setLoginError("Login failed. Please try again.");
      }
    } finally {
      setLoginPending(false);
    }
  };

  return (
    <section>
      <header className="page-header">
        <div>
          <h1 className="page-title">Employee Wellbeing HQ</h1>
          <p className="page-subtitle">
            Stay ahead of burnout with real-time stress telemetry, adaptive recommendations, and daily focus habits.
          </p>
        </div>
      </header>

      <div className="page-grid">
        {!auth ? (
          <div className="panel">
            <div className="panel__header">
              <div>
                <h2 className="panel__title">Employee Login</h2>
                <p className="panel__subtitle">Use your assigned account to unlock personalized insights.</p>
              </div>
            </div>
            <form className="form" onSubmit={handleLogin}>
              <label className="form-field">
                <span className="form-label">Username</span>
                <input
                  className="form-input"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="e.g. alex"
                  required
                />
              </label>
              <label className="form-field">
                <span className="form-label">Password</span>
                <input
                  className="form-input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  required
                />
              </label>
              {loginError && (
                <div className="form-error" role="alert">
                  {loginError}
                </div>
              )}
              <button className="button" type="submit" disabled={loginPending}>
                {loginPending ? "Signing in…" : "Sign in"}
              </button>
              <p className="caption">Demo accounts: alex/alex123, jordan/jordan123, priya/priya123.</p>
            </form>
          </div>
        ) : (
          <EmployeeView stress={stress} engagement={engagement} loading={loading} error={error} />
        )}

        <div className="panel">
          <div className="panel__header">
            <div>
              <h2 className="panel__title">Focus Planner</h2>
              <p className="panel__subtitle">Build micro-habits that reinforce recovery and momentum.</p>
            </div>
            <span className="chip chip--medium">Next 24 hours</span>
          </div>
          <ul className="list" style={{ gap: "0.5rem" }}>
            {DEEP_WORK_WINDOWS.map((window) => (
              <li key={window.slot} className="list__item list__item--compact">
                <div>
                  <strong>{window.slot}</strong>
                  <p className="caption">{window.label}</p>
                </div>
                <button className="button button--ghost" type="button">
                  Add to calendar
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {auth && error && (
        <div className="banner banner--warning" role="status">
          {error}
        </div>
      )}
    </section>
  );
}
