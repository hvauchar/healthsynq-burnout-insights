export interface StressTrendPoint {
  timestamp: string;
  score: number;
}

export interface EmployeeDemographics {
  name: string;
  age: number;
  gender: string;
  height_cm: number;
  height_imperial: string;
  weight_kg: number;
  weight_imperial: string;
}

export interface EmployeeProfileSummary {
  persona: string;
  overview: string;
  demographics: EmployeeDemographics;
}

export interface StressResponse {
  employee_id: string;
  stress_score: number;
  priority: string;
  trend: StressTrendPoint[];
  screen_time_minutes: number;
  profile: EmployeeProfileSummary;
}

export interface RecommendationItem {
  category: string;
  action: string;
  rationale: string;
  suggested_impact: string;
}

export interface EngagementResponse {
  employee_id: string;
  profile: EmployeeProfileSummary;
  recommendations: RecommendationItem[];
  nudges: string[];
  wellness_streak_days: number;
}

type EmployeeViewProps = {
  stress?: StressResponse;
  engagement?: EngagementResponse;
  loading?: boolean;
  error?: string | null;
};

function formatMinutes(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins.toString().padStart(2, "0")}m`;
}

function diffFromPrevious(trend: StressTrendPoint[]): number | null {
  if (trend.length < 2) return null;
  const last = trend[trend.length - 1].score;
  const prev = trend[trend.length - 2].score;
  return Math.round((last - prev) * 10) / 10;
}

export function EmployeeView({ stress, engagement, loading, error }: EmployeeViewProps) {
  if (loading) {
    return (
      <div className="panel" role="status">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Loading employee insights…</h2>
            <p className="panel__subtitle">Fetching stress telemetry and nudges.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel" role="alert">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Unable to load employee</h2>
            <p className="panel__subtitle">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!stress || !engagement) {
    return (
      <div className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Select an employee</h2>
            <p className="panel__subtitle">Choose someone from the roster to preview their stress signals.</p>
          </div>
        </div>
      </div>
    );
  }

  const { profile, stress_score, priority, trend, screen_time_minutes } = stress;
  const streak = engagement.wellness_streak_days;
  const delta = diffFromPrevious(trend);
  const latestChipClass =
    priority === "High" ? "chip chip--high" : priority === "Medium" ? "chip chip--medium" : "chip chip--low";
  const timeline = trend.slice(-5);

  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">{profile.demographics.name}</h2>
          <p className="panel__subtitle">{profile.persona} — {profile.overview}</p>
        </div>
        <span className={latestChipClass}>{priority}</span>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <p className="metric-title">Stress Score</p>
          <p className="metric-value">{Math.round(stress_score)}</p>
          {delta !== null && (
            <p className={`metric-trend ${delta > 0 ? "metric-trend--up" : "metric-trend--down"}`}>
              {delta > 0 ? "↑" : "↓"} {Math.abs(delta)} vs prev day
            </p>
          )}
        </div>
        <div className="metric-card">
          <p className="metric-title">Screen Time</p>
          <p className="metric-value">{formatMinutes(screen_time_minutes)}</p>
          <p className="metric-trend">Rolling 24h window</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Wellness Streak</p>
          <p className="metric-value">{streak} days</p>
          <p className="metric-trend">Keep streaks above 7 days</p>
        </div>
      </div>

      <div className="card-stack">
        {engagement.recommendations.map((recommendation) => (
          <div key={recommendation.action} className="list-item" style={{ alignItems: "flex-start" }}>
            <div>
              <strong>{recommendation.category}</strong>
              <p className="list-item__caption">{recommendation.action}</p>
              <p className="caption">{recommendation.rationale}</p>
            </div>
            <span className="chip">{recommendation.suggested_impact}</span>
          </div>
        ))}
      </div>

      <div>
        <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Recent trend</h3>
        <div className="timeline">
          {timeline.map((point) => {
            const formatted = new Date(point.timestamp);
            const label = formatted.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });
            return (
              <span key={point.timestamp} className="timeline-item">
                {label}: {point.score}
              </span>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Nudges</h3>
        <div className="list">
          {engagement.nudges.map((nudge) => (
            <div key={nudge} className="list-item">
              <p className="list-item__caption">{nudge}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
