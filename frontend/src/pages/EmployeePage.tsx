import { FormEvent, useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { EmployeeView, EngagementResponse, StressResponse } from "../views/EmployeeView";

interface InsightAlert {
  category: string;
  headline: string;
  detail: string;
}

interface AIInsightResponse {
  employee_id: string;
  generated_at: string;
  overall_wellbeing: string;
  alerts: InsightAlert[];
  recommendations: string[];
}

function formatInsightTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function EmployeePage() {
  const { auth, login } = useAuth();
  const [stress, setStress] = useState<StressResponse | undefined>();
  const [engagement, setEngagement] = useState<EngagementResponse | undefined>();
  const [insights, setInsights] = useState<AIInsightResponse | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginPending, setLoginPending] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!auth) {
      setStress(undefined);
      setEngagement(undefined);
      setError(null);
      setInsights(undefined);
      setInsightsError(null);
      return;
    }

    const token = auth.token;

    async function loadEmployeeDetails() {
      try {
        setLoading(true);
        setError(null);
        const [stressRes, engagementRes, insightsRes] = await Promise.all([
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
          fetch("/api/me/insights", {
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

        const [stressJson, engagementJson]: [StressResponse, EngagementResponse] = await Promise.all([
          stressRes.json(),
          engagementRes.json(),
        ]);
        setStress(stressJson);
        setEngagement(engagementJson);

        if (insightsRes.ok) {
          const insightsJson: AIInsightResponse = await insightsRes.json();
          setInsights(insightsJson);
          setInsightsError(null);
        } else {
          setInsights(undefined);
          setInsightsError("AI insights are temporarily unavailable.");
        }
      } catch (err) {
        console.error(err);
        setError("Unable to load employee data.");
        setStress(undefined);
        setEngagement(undefined);
        setInsights(undefined);
        setInsightsError("Unable to load AI insights.");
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
              <h2 className="panel__title">AI Wellbeing Insights</h2>
              <p className="panel__subtitle">
                Synthesized from your latest biometric and behavioral signals for rapid sense-making.
              </p>
            </div>
            {auth && insights && (
              <span className="chip chip--ghost">Updated {formatInsightTimestamp(insights.generated_at)}</span>
            )}
          </div>
          {!auth ? (
            <p className="caption">Sign in to unlock AI-generated wellbeing intelligence.</p>
          ) : loading ? (
            <p className="caption">Generating the latest insights…</p>
          ) : insights ? (
            <>
              <div className="list-item" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>Overall wellbeing</strong>
                  <p className="list-item__caption">{insights.overall_wellbeing}</p>
                </div>
              </div>

              <div>
                <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Alerts</h3>
                {insights.alerts.length > 0 ? (
                  <div className="list">
                    {insights.alerts.map((alert) => {
                      const categoryLabel = alert.category === "women" ? "Women-specific" : "General";
                      return (
                        <div
                          key={`${alert.headline}-${alert.category}`}
                          className="list-item"
                          style={{ alignItems: "flex-start" }}
                        >
                          <div>
                            <strong>{alert.headline}</strong>
                            <p className="list-item__caption">{alert.detail}</p>
                          </div>
                          <span className="chip">{categoryLabel}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="caption">No critical alerts detected today.</p>
                )}
              </div>

              <div>
                <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Recommendations</h3>
                {insights.recommendations.length > 0 ? (
                  <div className="list">
                    {insights.recommendations.map((recommendation) => (
                      <div key={recommendation} className="list-item" style={{ alignItems: "flex-start" }}>
                        <p className="list-item__caption">{recommendation}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="caption">No additional actions suggested right now.</p>
                )}
              </div>
            </>
          ) : (
            <div className="list-item" role="alert" style={{ alignItems: "flex-start" }}>
              <p className="list-item__caption">{insightsError ?? "No insights available."}</p>
            </div>
          )}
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
