import { Sparkline } from "../components/Sparkline";
import { MenstrualCycleCalendar, MenstrualCycleEvent } from "../components/MenstrualCycleCalendar";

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
  teams_active_hours?: number | null;
  teams_calls_hours?: number | null;
  teams_chat_messages?: number | null;
  outlook_calendar_hours?: number | null;
  outlook_meetings_scheduled?: number | null;
  outlook_meeting_duration_avg_minutes?: number | null;
  active_work_hours?: number | null;
  keyboard_mouse_activity_minutes?: number | null;
}

export interface MetricTrendPoint {
  timestamp: string;
  value: number;
}

export interface MenstrualCycleStressPoint {
  week: string;
  phase: string;
  stressIndex: number;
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
  collaboration_load_index?: number | null;
  digital_overload_index?: number | null;
  collaboration_trend?: MetricTrendPoint[];
  digital_overload_trend?: MetricTrendPoint[];
  menstrual_cycle_stress?: MenstrualCycleStressPoint[];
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

function formatIndexValue(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return Math.round(value).toString();
}

function describeCollaborationLoad(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "No recent collaboration signal";
  }
  if (value >= 80) {
    return "Critical coordination load — calendar triage needed";
  }
  if (value >= 65) {
    return "Elevated collaboration load — rebalance meetings";
  }
  if (value >= 45) {
    return "Moderate — watch overlapping sessions";
  }
  return "Healthy collaboration cadence";
}

function describeDigitalOverload(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "No recent device signal";
  }
  if (value >= 80) {
    return "Critical digital fatigue — enforce deep rest";
  }
  if (value >= 65) {
    return "High screen pressure — schedule screen breaks";
  }
  if (value >= 45) {
    return "Moderate strain — keep micro-pauses";
  }
  return "Healthy digital rhythm";
}

function MenstrualCycleStressChart({ data }: { data: MenstrualCycleStressPoint[] }) {
  if (!data || data.length === 0) return null;

  const maxStress = Math.max(...data.map(d => d.stressIndex));
  const chartHeight = 200;
  const barWidth = 80;
  const gap = 20;
  const chartWidth = data.length * (barWidth + gap) + gap;

  return (
    <div style={{ 
      padding: "1.5rem", 
      background: "rgba(255, 255, 255, 0.03)", 
      borderRadius: "8px",
      border: "1px solid rgba(255, 255, 255, 0.1)"
    }}>
      <h3 style={{ 
        fontSize: "1.1rem", 
        fontWeight: 600, 
        marginBottom: "0.5rem",
        color: "#f8fafc"
      }}>
        Menstrual Cycle Stress Analysis
      </h3>
      <p style={{ 
        fontSize: "0.875rem", 
        color: "#94a3b8", 
        marginBottom: "1.5rem" 
      }}>
        Stress index variation across menstrual cycle phases
      </p>
      
      <div style={{ 
        display: "flex", 
        gap: `${gap}px`,
        padding: "1rem 0",
        paddingBottom: "1rem",
        overflowX: "auto",
        position: "relative"
      }}>
        {data.map((point, index) => {
          const barHeight = Math.max((point.stressIndex / maxStress) * chartHeight, 30);
          const barColor = point.stressIndex >= 75 ? "#ef4444" : 
                          point.stressIndex >= 60 ? "#f97316" : 
                          point.stressIndex >= 45 ? "#fbbf24" : "#10b981";
          
          return (
            <div key={index} style={{ 
              display: "flex", 
              flexDirection: "column",
              alignItems: "center",
              minWidth: `${barWidth}px`,
              position: "relative"
            }}>
              {/* Spacer to push bar to baseline */}
              <div style={{ 
                height: `${chartHeight - barHeight + 30}px`,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center"
              }}>
                <div style={{ 
                  fontSize: "0.875rem", 
                  fontWeight: 600, 
                  color: "#f8fafc",
                  paddingBottom: "0.5rem"
                }}>
                  {point.stressIndex}
                </div>
              </div>
              
              {/* Bar */}
              <div style={{
                width: `${barWidth}px`,
                height: `${barHeight}px`,
                backgroundColor: barColor,
                borderRadius: "4px 4px 0 0",
                transition: "all 0.3s ease",
                position: "relative",
                zIndex: 1
              }}>
                <div style={{
                  position: "absolute",
                  top: "-8px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "100%",
                  height: "100%",
                  background: `linear-gradient(180deg, ${barColor}00 0%, ${barColor} 100%)`,
                  filter: "blur(8px)",
                  opacity: 0.5,
                  pointerEvents: "none"
                }}></div>
              </div>
              
              {/* Labels */}
              <div style={{
                marginTop: "0.75rem",
                textAlign: "center"
              }}>
                <div style={{ 
                  fontSize: "0.875rem", 
                  fontWeight: 600,
                  color: "#e2e8f0",
                  marginBottom: "0.5rem"
                }}>
                  {point.week}
                </div>
                <div style={{ 
                  fontSize: "0.875rem", 
                  color: "#fbbf24",
                  fontWeight: 600,
                  maxWidth: `${barWidth}px`,
                  wordWrap: "break-word"
                }}>
                  {point.phase}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div style={{ 
        marginTop: "0.5rem", 
        padding: "1rem",
        background: "rgba(59, 130, 246, 0.1)",
        borderLeft: "3px solid #3b82f6",
        borderRadius: "4px"
      }}>
        <p style={{ 
          fontSize: "0.875rem", 
          color: "#bfdbfe",
          lineHeight: "1.5"
        }}>
          <strong>Insight:</strong> Stress levels vary significantly across the menstrual cycle. 
          The menstrual phase shows elevated stress ({data[3]?.stressIndex || 76}), 
          which may benefit from adjusted workload and wellness support during this period.
        </p>
      </div>
    </div>
  );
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

  const {
    profile,
    stress_score,
    priority,
    trend,
    screen_time_minutes,
    biometric_trend,
    behavioral_trend,
    collaboration_load_index,
    digital_overload_index,
    collaboration_trend: collaborationTrendRaw = [],
    digital_overload_trend: digitalOverloadTrendRaw = [],
  } = stress;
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
  const collaborationTrend = (collaborationTrendRaw ?? []).map((point) => ({
    timestamp: point.timestamp,
    value: point.value,
  }));
  const digitalOverloadTrend = (digitalOverloadTrendRaw ?? []).map((point) => ({
    timestamp: point.timestamp,
    value: point.value,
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
  const latestCollaborationIndex = latestFromSeries(collaborationTrend) ?? (collaboration_load_index ?? null);
  const latestDigitalOverloadIndex = latestFromSeries(digitalOverloadTrend) ?? (digital_overload_index ?? null);

  // Mock menstrual cycle data for Priya Patel
  const isPriyaPatel = profile.demographics.name.toLowerCase().includes("priya patel");
  const menstrualCycleData: MenstrualCycleStressPoint[] = isPriyaPatel 
    ? stress.menstrual_cycle_stress || [
        { week: "Week 1", phase: "Follicular Phase", stressIndex: 58 },
        { week: "Week 2", phase: "Ovulation", stressIndex: 52 },
        { week: "Week 3", phase: "Luteal Phase", stressIndex: 68 },
        { week: "Week 4", phase: "Menstrual Phase", stressIndex: 76 }
      ]
    : [];

  const menstrualCalendarEvents: MenstrualCycleEvent[] = isPriyaPatel
    ? [
        ...Array.from({ length: 7 }, (_, idx) => ({
          date: `2025-11-${String(idx + 1).padStart(2, "0")}`,
          phase: "Follicular" as const,
        })),
        ...Array.from({ length: 2 }, (_, idx) => ({
          date: `2025-11-${String(idx + 8).padStart(2, "0")}`,
          phase: "Ovulation" as const,
        })),
        ...Array.from({ length: 12 }, (_, idx) => ({
          date: `2025-11-${String(idx + 10).padStart(2, "0")}`,
          phase: "Luteal" as const,
        })),
        ...Array.from({ length: 5 }, (_, idx) => ({
          date: `2025-11-${String(idx + 22).padStart(2, "0")}`,
          phase: "Menstrual" as const,
        })),
      ]
    : [];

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
        <div className="metric-card">
          <p className="metric-title">Collaboration Load</p>
          <p className="metric-value">{formatIndexValue(latestCollaborationIndex)}</p>
          <p className="metric-trend">{describeCollaborationLoad(latestCollaborationIndex)}</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Digital Overload</p>
          <p className="metric-value">{formatIndexValue(latestDigitalOverloadIndex)}</p>
          <p className="metric-trend">{describeDigitalOverload(latestDigitalOverloadIndex)}</p>
        </div>
      </div>

      {isPriyaPatel && (
        <div style={{ marginBottom: "2rem" }}>
          {menstrualCycleData.length > 0 && <MenstrualCycleStressChart data={menstrualCycleData} />}
          <div style={{ marginTop: "1.25rem" }}>
            <MenstrualCycleCalendar events={menstrualCalendarEvents} month={10} year={2025} />
          </div>
        </div>
      )}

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
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">Collaboration Load Index</p>
            <span className="chip chip--ghost">0-100</span>
          </div>
          <Sparkline
            data={collaborationTrend}
            color="#38bdf8"
            valueFormatter={(value) => `${value.toFixed(0)}`}
            emptyLabel="No collaboration telemetry"
          />
          <p className="caption">{describeCollaborationLoad(latestCollaborationIndex)}</p>
        </div>
        <div className="insights-card">
          <div className="insights-card__header">
            <p className="insights-card__title">Digital Overload Index</p>
            <span className="chip chip--ghost">0-100</span>
          </div>
          <Sparkline
            data={digitalOverloadTrend}
            color="#d946ef"
            valueFormatter={(value) => `${value.toFixed(0)}`}
            emptyLabel="No device telemetry"
          />
          <p className="caption">{describeDigitalOverload(latestDigitalOverloadIndex)}</p>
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
