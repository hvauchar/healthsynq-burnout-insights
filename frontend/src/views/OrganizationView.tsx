const DEPARTMENTS = [
  { name: "Platform", score: 68.4, risk: 0.32, trend: "↗" },
  { name: "AI Lab", score: 61.0, risk: 0.47, trend: "↗" },
  { name: "Field Ops", score: 74.2, risk: 0.21, trend: "→" },
];

export function OrganizationView() {
  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Enterprise Wellness Index</h2>
          <p className="panel__subtitle">Macro trendline derived from physiological, workload, and engagement signals.</p>
        </div>
        <span className="chip chip--medium">Moderate risk</span>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <p className="metric-title">Wellness Index</p>
          <p className="metric-value">69.3</p>
          <p className="metric-trend metric-trend--down">↓ 1.4 week over week</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Predictive Risk</p>
          <p className="metric-value">0.41</p>
          <p className="metric-trend">AI Lab at highest risk</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Nudges Today</p>
          <p className="metric-value">42</p>
          <p className="metric-trend">Teams • Email • Mobile</p>
        </div>
      </div>

      <div className="card-stack">
        <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Department drilldown</h3>
        <div className="list">
          {DEPARTMENTS.map((dept) => (
            <div key={dept.name} className="list-item">
              <div>
                <strong>{dept.name}</strong>
                <p className="list-item__caption">Risk {dept.risk.toFixed(2)} • Trend {dept.trend}</p>
              </div>
              <span className="chip">Score {dept.score}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel__header" style={{ padding: 0 }}>
        <div>
          <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Engagement</h3>
          <p className="panel__subtitle">Teams bot nudges and gamified streaks keep momentum high.</p>
        </div>
      </div>
      <div className="metrics-grid">
        <div className="metric-card">
          <p className="metric-title">Active Streaks</p>
          <p className="metric-value">63</p>
          <p className="metric-trend">Goal 75</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Nudge Response</p>
          <p className="metric-value">68%</p>
          <p className="metric-trend metric-trend--up">↑ 4% vs last week</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Policy Impact</p>
          <p className="metric-value">+12%</p>
          <p className="metric-trend">Focus Friday adoption</p>
        </div>
      </div>
    </div>
  );
}
