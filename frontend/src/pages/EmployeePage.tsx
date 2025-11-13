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
  persona?: string;
  name?: string;
}

function formatInsightTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatGeneratedDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function extractBulletPoints(text: string): string[] {
  if (!text) {
    return [];
  }
  const sentences = text.match(/[^.!?]+[.!?]?/g);
  if (!sentences) {
    return [text.trim()];
  }
  return sentences.map((entry) => entry.trim()).filter((entry) => entry.length > 0);
}

type CredentialErrors = {
  username?: string;
  password?: string;
};

function validateCredentials(usernameValue: string, passwordValue: string): CredentialErrors {
  const trimmedUsername = usernameValue.trim();
  const trimmedPassword = passwordValue.trim();
  const errors: CredentialErrors = {};

  if (trimmedUsername && trimmedUsername.length < 3) {
    errors.username = "Username must be at least 3 characters.";
  }

  if (trimmedPassword && trimmedPassword.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  return errors;
}

const LOGIN_HIGHLIGHTS = [
  {
    icon: "🛡️",
    text: "Session tokens rotate on each sign-in to keep access scoped.",
  },
  {
    icon: "⏱️",
    text: "Idle sessions close automatically after 30 minutes to prevent drift.",
  },
  {
    icon: "🤖",
    text: "Successful login hands you straight to the AI wellbeing insights console.",
  },
];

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
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<CredentialErrors>({});

  const wellbeingPoints = insights ? extractBulletPoints(insights.overall_wellbeing) : [];
  const alertItems = insights?.alerts ?? [];
  const recommendationItems = insights?.recommendations ?? [];
  const isFormValid =
    username.trim().length > 0 &&
    password.trim().length > 0 &&
    !formErrors.username &&
    !formErrors.password;
  const usernameDescribedBy = formErrors.username
    ? "login-username-hint login-username-error"
    : "login-username-hint";
  const passwordDescribedBy = formErrors.password
    ? "login-password-hint login-password-error"
    : "login-password-hint";

  const pageGridClass = auth ? "page-grid" : "page-grid page-grid--auth";

  useEffect(() => {
    const nextErrors = validateCredentials(username, password);
    setFormErrors((prevErrors) => {
      if (prevErrors.username === nextErrors.username && prevErrors.password === nextErrors.password) {
        return prevErrors;
      }
      return nextErrors;
    });
  }, [username, password]);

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

    if (!isFormValid) {
      const validation = validateCredentials(username, password);
      setFormErrors(validation);
      setLoginError("Please resolve the highlighted fields before signing in.");
      return;
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedPassword = password.trim();
    setLoginPending(true);
    try {
      await login(normalizedUsername, normalizedPassword);
      setUsername("");
      setPassword("");
      setFormErrors({});
      setShowPassword(false);
    } catch (err) {
      if (err instanceof TypeError) {
        setLoginError("Unable to reach the API. Ensure the backend service is running and reachable.");
      } else if (err instanceof Error) {
        setLoginError(err.message);
      } else {
        setLoginError("Login failed. Please try again.");
      }
    } finally {
      setLoginPending(false);
    }
  };

  const insightsPanel = (
    <div className={`panel${insights ? " panel--ai" : ""}`}>
      <div className="panel__header">
        <div>
          <h2 className="panel__title">AI Wellbeing Insights</h2>
          <p className="panel__subtitle">
            Synthesized from your latest biometric and behavioral signals for rapid sense-making.
          </p>
        </div>
        {insights && (
          <div className="ai-header">
            <div className="ai-badge">
              <span className="ai-badge__pulse" aria-hidden="true" />
              <span>AI generated</span>
            </div>
            <span className="ai-timestamp">
              {formatGeneratedDate(insights.generated_at)} · {formatInsightTimestamp(insights.generated_at)}
            </span>
          </div>
        )}
      </div>
      {loading ? (
        <p className="caption">Generating the latest insights…</p>
      ) : insights ? (
        <>
          <div className="ai-section">
            <div className="ai-section__header">
              <div className="ai-section__title">
                <span className="ai-section__icon" aria-hidden="true">🌐</span>
                <strong>Overall wellbeing</strong>
              </div>
              {insights.persona && insights.name && (
                <span className="ai-section__context">
                  {insights.persona} · {insights.name}
                </span>
              )}
            </div>
            {wellbeingPoints.length > 0 ? (
              <ul className="ai-list">
                {wellbeingPoints.map((point, index) => (
                  <li key={`wellbeing-${index}`} className="ai-list__item">
                    {point}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="caption">No wellbeing summary available today.</p>
            )}
          </div>

          <div className="ai-section">
            <div className="ai-section__header">
              <div className="ai-section__title">
                <span className="ai-section__icon" aria-hidden="true">⚠️</span>
                <strong>Alerts</strong>
              </div>
              <span className="ai-section__context">Watchouts to address within 24 hours</span>
            </div>
            {alertItems.length > 0 ? (
              <ul className="ai-list ai-list--alert">
                {alertItems.map((alert) => {
                  const categoryLabel = alert.category === "women" ? "Women-specific" : "General";
                  const tagClass = alert.category === "women" ? "ai-tag ai-tag--accent" : "ai-tag";
                  return (
                    <li key={`${alert.headline}-${alert.category}`} className="ai-list__item">
                      <div className="ai-list__content">
                        <span className="ai-list__headline">{alert.headline}</span>
                        <p className="ai-list__caption">{alert.detail}</p>
                      </div>
                      <span className={tagClass}>{categoryLabel}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="caption">No critical alerts detected today.</p>
            )}
          </div>

          <div className="ai-section">
            <div className="ai-section__header">
              <div className="ai-section__title">
                <span className="ai-section__icon" aria-hidden="true">💡</span>
                <strong>Recommendations</strong>
              </div>
              <span className="ai-section__context">Next best steps curated for you</span>
            </div>
            {recommendationItems.length > 0 ? (
              <ul className="ai-list ai-list--recommendation">
                {recommendationItems.map((recommendation, index) => (
                  <li key={`recommendation-${index}`} className="ai-list__item">
                    <div className="ai-list__content">
                      <span className="ai-list__headline">Action {index + 1}</span>
                      <p className="ai-list__caption">{recommendation}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="caption">No additional actions suggested right now.</p>
            )}
          </div>
        </>
      ) : (
        <div className="list-item" role="alert" style={{ alignItems: "flex-start" }}>
          <p className="list-item__caption">{insightsError ?? "AI insights are temporarily unavailable."}</p>
        </div>
      )}
    </div>
  );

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

  <div className={pageGridClass}>
        {!auth ? (
          <div className="panel login-panel">
            <div className="panel__header login-panel__header">
              <div>
                <h2 className="panel__title">Employee Login</h2>
                <p className="panel__subtitle">Use your assigned account to unlock personalized insights.</p>
              </div>
              <span className="login-panel__badge">Secure portal</span>
            </div>
            <div className="login-panel__meta">
              <strong>Single sign-on pilot:</strong> Sessions auto-expire if idle and require the latest cohort credentials.
            </div>
            <form className="form" onSubmit={handleLogin} aria-busy={loginPending}>
              <label className="form-field">
                <span className="form-label">Username</span>
                <input
                  className={`form-input${formErrors.username ? " form-input--error" : ""}`}
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="e.g. alex"
                  disabled={loginPending}
                  required
                  aria-invalid={Boolean(formErrors.username)}
                  aria-describedby={usernameDescribedBy}
                />
                <span id="login-username-hint" className="form-hint">
                  Use the lowercase handle issued in your welcome email.
                </span>
                {formErrors.username && (
                  <span id="login-username-error" className="form-feedback form-feedback--error" role="alert">
                    {formErrors.username}
                  </span>
                )}
              </label>
              <label className="form-field">
                <span className="form-label">Password</span>
                <div className="form-input-group">
                  <input
                    className={`form-input${formErrors.password ? " form-input--error" : ""}`}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    disabled={loginPending}
                    required
                    aria-invalid={Boolean(formErrors.password)}
                    aria-describedby={passwordDescribedBy}
                  />
                  <button
                    type="button"
                    className="form-input-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    disabled={loginPending}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <span id="login-password-hint" className="form-hint">
                  Minimum six characters; demo accounts follow the firstname123 pattern.
                </span>
                {formErrors.password && (
                  <span id="login-password-error" className="form-feedback form-feedback--error" role="alert">
                    {formErrors.password}
                  </span>
                )}
              </label>
              {loginError && (
                <div className="form-error" role="alert" aria-live="assertive">
                  {loginError}
                </div>
              )}
              <button className="button button--full" type="submit" disabled={loginPending || !isFormValid}>
                {loginPending ? "Signing in…" : "Sign in"}
              </button>
            </form>
            <div className="login-demo">
              <span className="login-demo__title">Demo accounts</span>
              <div className="login-demo__list">
                <code>alex / alex123</code>
                <code>jordan / jordan123</code>
                <code>priya / priya123</code>
              </div>
            </div>
            <ul className="login-highlights">
              {LOGIN_HIGHLIGHTS.map((highlight) => (
                <li key={highlight.text} className="login-highlights__item">
                  <span className="login-highlights__icon" aria-hidden="true">{highlight.icon}</span>
                  <span>{highlight.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <EmployeeView stress={stress} engagement={engagement} loading={loading} error={error} />
            {insightsPanel}
          </>
        )}
      </div>

      {auth && error && (
        <div className="banner banner--warning" role="status">
          {error}
        </div>
      )}
    </section>
  );
}
