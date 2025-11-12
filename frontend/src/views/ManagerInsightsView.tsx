import type { ManagerAIInsights } from "./ManagerView";

type ManagerInsightsViewProps = {
  insights?: ManagerAIInsights | null;
  loading?: boolean;
  error?: string | null;
};

function toBulletPoints(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export function ManagerInsightsView({ insights, loading, error }: ManagerInsightsViewProps) {
  if (loading) {
    return (
      <div className="panel panel--ai" role="status">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Generating AI insights…</h2>
            <p className="panel__subtitle">Synthesizing wellbeing signals across the team.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel panel--ai" role="alert">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">AI insights unavailable</h2>
            <p className="panel__subtitle">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="panel panel--ai">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">AI insights not ready</h2>
            <p className="panel__subtitle">Authenticate with a manager account to view synthesized guidance.</p>
          </div>
        </div>
      </div>
    );
  }

  const generated = new Date(insights.generated_at);
  const summaryBullets = toBulletPoints(insights.summary);

  return (
    <div className="panel panel--ai">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">AI Team Insights</h2>
          <p className="panel__subtitle">Narrative summarization from collaboration, overload, and recovery metrics.</p>
        </div>
        <span className="chip chip--ghost">
          {generated.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          {" · "}
          {generated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>

      <div className="ai-section">
        <div className="ai-section__header">
          <div className="ai-section__title">
            <span className="ai-section__icon" aria-hidden="true">🧠</span>
            <strong>Summary</strong>
          </div>
        </div>
        {summaryBullets.length > 0 ? (
          <ul className="ai-list">
            {summaryBullets.map((bullet, index) => (
              <li key={`summary-${index}`} className="ai-list__item">
                {bullet}
              </li>
            ))}
          </ul>
        ) : (
          <p className="caption">No narrative summary generated.</p>
        )}
      </div>

      <div className="ai-section">
        <div className="ai-section__header">
          <div className="ai-section__title">
            <span className="ai-section__icon" aria-hidden="true">⚠️</span>
            <strong>Alerts</strong>
          </div>
          <span className="ai-section__context">Prioritized by burnout risk</span>
        </div>
        {insights.alerts.length > 0 ? (
          <ul className="ai-list ai-list--alert">
            {insights.alerts.map((alert, index) => (
              <li key={`alert-${index}`} className="ai-list__item">
                <div className="ai-list__content">
                  <span className="ai-list__headline">{alert}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="caption">No critical alerts detected in the latest run.</p>
        )}
      </div>

      <div className="ai-section">
        <div className="ai-section__header">
          <div className="ai-section__title">
            <span className="ai-section__icon" aria-hidden="true">💡</span>
            <strong>Recommendations</strong>
          </div>
          <span className="ai-section__context">Next best actions for managers</span>
        </div>
        {insights.recommendations.length > 0 ? (
          <ul className="ai-list ai-list--recommendation">
            {insights.recommendations.map((recommendation, index) => (
              <li key={`rec-${index}`} className="ai-list__item">
                <div className="ai-list__content">
                  <span className="ai-list__headline">Action {index + 1}</span>
                  <p className="ai-list__caption">{recommendation}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="caption">No additional recommendations generated.</p>
        )}
      </div>
    </div>
  );
}
