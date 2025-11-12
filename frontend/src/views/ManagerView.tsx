import { Sparkline } from "../components/Sparkline";
import type { MetricTrendPoint } from "./EmployeeView";

export interface ManagerTeamStress {
  team_member_id: string;
  anonymized_hash: string;
  stress_score: number;
  risk_level: string;
}

export interface ManagerAggregateSummary {
  headcount: number;
  high_risk_count: number;
  average_stress_score: number;
  average_collaboration_index?: number | null;
  average_digital_overload_index?: number | null;
  average_after_hours_minutes?: number | null;
  average_weekend_work_minutes?: number | null;
  average_focus_time_hours?: number | null;
  average_meetings_count?: number | null;
}

export interface ManagerTrendSeries {
  metric: string;
  label: string;
  unit: string;
  points: MetricTrendPoint[];
}

export interface ManagerAIInsights {
  generated_at: string;
  summary: string;
  alerts: string[];
  recommendations: string[];
}

export interface ManagerTeamBreakdown {
  employee_id: string;
  display_name: string;
  stress_score: number;
  stress_priority: string;
  collaboration_index?: number | null;
  digital_overload_index?: number | null;
  after_hours_minutes?: number | null;
  weekend_work_minutes?: number | null;
  focus_time_hours?: number | null;
  meetings_count?: number | null;
}

export interface ManagerDashboardResponse {
  manager_id: string;
  team_heatmap: ManagerTeamStress[];
  burnout_alerts: string[];
  aggregate_summary: ManagerAggregateSummary;
  trend_series: ManagerTrendSeries[];
  team_breakdown: ManagerTeamBreakdown[];
  ai_insights: ManagerAIInsights;
}

type ManagerViewProps = {
  dashboard?: ManagerDashboardResponse | null;
  loading?: boolean;
  error?: string | null;
};

const COLOR_MAP: Record<string, string> = {
  stress: "#f97316",
  collaboration: "#38bdf8",
  overload: "#fb7185",
  after_hours: "#a855f7",
};

function riskChipClass(priority: string): string {
  const normalized = priority.toLowerCase();
  if (normalized === "high") return "chip chip--high";
  if (normalized === "medium") return "chip chip--medium";
  return "chip chip--low";
}

function formatIndex(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return Math.round(value).toString();
}

function formatMinutes(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  if (value >= 120) {
    return `${(value / 60).toFixed(1)} h`;
  }
  return `${Math.round(value)} m`;
}

function formatHours(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return `${value.toFixed(1)} h`;
}

function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toFixed(1);
}

function summarizeWorkload(member: ManagerTeamBreakdown): string {
  const parts = [
    { label: "After-hours", value: formatMinutes(member.after_hours_minutes) },
    { label: "Weekend", value: formatMinutes(member.weekend_work_minutes) },
    { label: "Focus", value: formatHours(member.focus_time_hours) },
    { label: "Meetings", value: formatCount(member.meetings_count) },
  ]
    .filter((entry) => entry.value !== "—")
    .map((entry) => `${entry.label} ${entry.value}`);

  if (parts.length === 0) {
    return "No recent workload telemetry.";
  }
  return parts.join(" · ");
}

export function ManagerView({ dashboard, loading, error }: ManagerViewProps) {
  if (loading) {
    return (
      <div className="panel" role="status">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Loading manager dashboard…</h2>
            <p className="panel__subtitle">Aggregating team stress, workload, and recovery metrics.</p>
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
            <h2 className="panel__title">Unable to load manager view</h2>
            <p className="panel__subtitle">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Manager dashboard unavailable</h2>
            <p className="panel__subtitle">Sign in with a manager account to unlock team-wide insights.</p>
          </div>
        </div>
      </div>
    );
  }

  const { aggregate_summary: summary, trend_series: trends, team_heatmap, team_breakdown } = dashboard;
  const breakdownById = new Map(team_breakdown.map((member) => [member.employee_id, member]));

  const summaryCards: Array<{ key: string; title: string; value: string; helper?: string }> = [
    {
      key: "headcount",
      title: "Team members",
      value: summary.headcount.toString(),
      helper: "Active in dataset",
    },
    {
      key: "highRisk",
      title: "High risk teammates",
      value: summary.high_risk_count.toString(),
      helper: summary.high_risk_count ? "Needs intervention" : "Within safe range",
    },
    {
      key: "avgStress",
      title: "Avg stress score",
      value: summary.average_stress_score.toFixed(1),
      helper: "Out of 100",
    },
  ];

  if (summary.average_collaboration_index !== null && summary.average_collaboration_index !== undefined) {
    summaryCards.push({
      key: "avgCollab",
      title: "Collaboration load",
      value: formatIndex(summary.average_collaboration_index),
      helper: "Index 0-100",
    });
  }

  if (summary.average_digital_overload_index !== null && summary.average_digital_overload_index !== undefined) {
    summaryCards.push({
      key: "avgOverload",
      title: "Digital overload",
      value: formatIndex(summary.average_digital_overload_index),
      helper: "Index 0-100",
    });
  }

  if (summary.average_after_hours_minutes !== null && summary.average_after_hours_minutes !== undefined) {
    summaryCards.push({
      key: "avgAfterHours",
      title: "After-hours load",
      value: formatMinutes(summary.average_after_hours_minutes),
      helper: "Rolling 7-day avg",
    });
  }

  if (summary.average_focus_time_hours !== null && summary.average_focus_time_hours !== undefined) {
    summaryCards.push({
      key: "avgFocus",
      title: "Focus time",
      value: formatHours(summary.average_focus_time_hours),
      helper: "Deep work per day",
    });
  }

  const chartSeries = trends.filter((series) => series.points.length > 0);

  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Team wellbeing pulse</h2>
          <p className="panel__subtitle">
            Real-time aggregation of stress, collaboration, and recovery signals across the team.
          </p>
        </div>
      </div>

      <div className="metrics-grid">
        {summaryCards.map((card) => (
          <div key={card.key} className="metric-card">
            <div className="metric-title">{card.title}</div>
            <div className="metric-value">{card.value}</div>
            {card.helper && <div className="metric-trend">{card.helper}</div>}
          </div>
        ))}
      </div>

      {chartSeries.length > 0 && (
        <div className="insights-grid">
          {chartSeries.map((series) => {
            const sparklineData = series.points.map((point) => ({ timestamp: point.timestamp, value: point.value }));
            const formatter = series.metric === "after_hours"
              ? (value: number) => (value >= 120 ? `${(value / 60).toFixed(1)}h` : `${Math.round(value)}m`)
              : undefined;
            return (
              <div key={series.metric} className="insights-card">
                <div className="insights-card__header">
                  <h3 className="insights-card__title">{series.label}</h3>
                  <span className="chip chip--ghost">{series.unit}</span>
                </div>
                <Sparkline
                  data={sparklineData}
                  color={COLOR_MAP[series.metric] ?? undefined}
                  valueFormatter={formatter}
                  emptyLabel="No data captured"
                />
              </div>
            );
          })}
        </div>
      )}

      {team_heatmap.length > 0 && (
        <div className="panel-section">
          <div className="panel-section__heading">
            <h3 className="panel-section__title">Team stress heatmap</h3>
            <p className="panel__subtitle">
              Highest-stress teammates surface first with collaboration and overload context.
            </p>
          </div>
          <div className="heatmap">
            {team_heatmap.map((entry) => {
              const member = breakdownById.get(entry.team_member_id);
              return (
                <div key={entry.anonymized_hash} className="heatmap-tile" data-risk={entry.risk_level}>
                  <strong>{member?.display_name ?? entry.anonymized_hash}</strong>
                  <p className="metric-value" style={{ fontSize: "1.75rem" }}>{entry.stress_score.toFixed(1)}</p>
                  <p className="list-item__caption">
                    {member ? `${member.stress_priority} priority` : "Stress score"}
                  </p>
                  {member && (
                    <div className="chip-row">
                      {member.collaboration_index !== null && member.collaboration_index !== undefined && (
                        <span className="chip chip--ghost">Collab {formatIndex(member.collaboration_index)}</span>
                      )}
                      {member.digital_overload_index !== null && member.digital_overload_index !== undefined && (
                        <span className="chip chip--ghost">Overload {formatIndex(member.digital_overload_index)}</span>
                      )}
                      {member.after_hours_minutes !== null && member.after_hours_minutes !== undefined && (
                        <span className="chip chip--ghost">After-hours {formatMinutes(member.after_hours_minutes)}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {team_breakdown.length > 0 && (
        <div className="panel-section">
          <div className="panel-section__heading">
            <h3 className="panel-section__title">Work patterns by teammate</h3>
            <p className="panel__subtitle">Rolling 7-day averages for workload and recovery signals.</p>
          </div>
          <div className="list">
            {team_breakdown.map((member) => (
              <div key={member.employee_id} className="list-item" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{member.display_name}</strong>
                  <p className="list-item__caption">{summarizeWorkload(member)}</p>
                  <div className="chip-row">
                    {member.collaboration_index !== null && member.collaboration_index !== undefined && (
                      <span className="chip chip--ghost">Collab {formatIndex(member.collaboration_index)}</span>
                    )}
                    {member.digital_overload_index !== null && member.digital_overload_index !== undefined && (
                      <span className="chip chip--ghost">Overload {formatIndex(member.digital_overload_index)}</span>
                    )}
                  </div>
                </div>
                <span className={riskChipClass(member.stress_priority)}>{member.stress_priority}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
