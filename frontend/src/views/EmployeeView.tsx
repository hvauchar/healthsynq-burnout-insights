import { Sparkline } from "../components/Sparkline";

export interface StressTrendPoint {
  timestamp: string;
  score: number;
}

export interface BiometricTrendPoint {
  timestamp: string;
  sleep_quality: number | null;
  sleep_duration_hours: number | null;
  hrv_ms: number | null;
  resting_heart_rate_bpm: number | null;
}

export interface BehavioralTrendPoint {
  timestamp: string;
  screen_time_hours: number | null;
  after_hours_minutes: number | null;
  weekend_work_minutes: number | null;
  meetings_count: number | null;
  focus_time_hours: number | null;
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
  biometric_trend: BiometricTrendPoint[];
  behavioral_trend: BehavioralTrendPoint[];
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

  const { profile, stress_score, priority, trend, screen_time_minutes, biometric_trend, behavioral_trend } = stress;
  const streak = engagement.wellness_streak_days;
  const delta = diffFromPrevious(trend);
  const latestChipClass =
    priority === "High" ? "chip chip--high" : priority === "Medium" ? "chip chip--medium" : "chip chip--low";
  const stressTrendData = trend.map((point) => ({ timestamp: point.timestamp, value: point.score }));
  const sleepQualityTrend = biometric_trend.map((point) => ({
    timestamp: point.timestamp,
    value: point.sleep_quality,
  }));
  const hrvTrend = biometric_trend.map((point) => ({
    timestamp: point.timestamp,
    value: point.hrv_ms,
  }));
  const screenTimeTrend = behavioral_trend.map((point) => ({
    timestamp: point.timestamp,
    value: point.screen_time_hours,
  }));
  const afterHoursTrend = behavioral_trend.map((point) => ({
    timestamp: point.timestamp,
    value: point.after_hours_minutes,
  }));

  const latestFromSeries = (series: { value: number | null }[]): number | null => {
    for (let idx = series.length - 1; idx >= 0; idx -= 1) {
      const sample = series[idx];
      if (sample && sample.value !== null && !Number.isNaN(sample.value)) {
        return sample.value;
      }
    }
    return null;
  };

  const latestSleepQuality = latestFromSeries(sleepQualityTrend);
  const latestHRV = latestFromSeries(hrvTrend);
  const latestScreenHours = latestFromSeries(screenTimeTrend);
  const latestAfterHours = latestFromSeries(afterHoursTrend);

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

      <div className="insights-grid">
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">Composite Stress</p>
            <span className="chip chip--ghost">Daily score</span>
          </div>
          <Sparkline data={stressTrendData} color="#ef4444" valueFormatter={(value) => value.toFixed(0)} />
          <p className="caption">Latest reading {Math.round(stress_score)} — {priority} risk.</p>
        </div>
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">Sleep Quality</p>
            <span className="chip chip--ghost">Score / 100</span>
          </div>
          <Sparkline
            data={sleepQualityTrend}
            color="#2dd4bf"
            valueFormatter={(value) => `${value.toFixed(0)}`}
            emptyLabel="Awaiting sleep readings"
          />
          <p className="caption">
            {latestSleepQuality !== null ? `Latest score ${Math.round(latestSleepQuality)} / 100.` : "No recent sleep telemetry."}
          </p>
        </div>
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">HRV</p>
            <span className="chip chip--ghost">Milliseconds</span>
          </div>
          <Sparkline
            data={hrvTrend}
            color="#6366f1"
            valueFormatter={(value) => value.toFixed(0)}
            emptyLabel="No HRV readings"
          />
          <p className="caption">
            {latestHRV !== null ? `Latest HRV ${Math.round(latestHRV)} ms — higher is better.` : "No recent HRV data."}
          </p>
        </div>
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">Screen Time</p>
            <span className="chip chip--ghost">Hours</span>
          </div>
          <Sparkline
            data={screenTimeTrend}
            color="#f97316"
            valueFormatter={(value) => `${value.toFixed(1)}h`}
            emptyLabel="No screen usage data"
          />
          <p className="caption">
            {latestScreenHours !== null ? `Latest ${latestScreenHours.toFixed(1)} hours on devices.` : "No recorded screen time."}
          </p>
        </div>
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">After-hours Load</p>
            <span className="chip chip--ghost">Minutes</span>
          </div>
          <Sparkline
            data={afterHoursTrend}
            color="#14b8a6"
            valueFormatter={(value) => `${value.toFixed(0)}m`}
            emptyLabel="No after-hours activity"
          />
          <p className="caption">
            {latestAfterHours !== null ? `Latest ${Math.round(latestAfterHours)} minutes outside core hours.` : "No recent after-hours work."}
          </p>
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
