const TEAM_CELLS = [
  { name: "Team Alpha", score: 68, risk: "medium", signal: "Focus time improving" },
  { name: "Team Phoenix", score: 78, risk: "high", signal: "After-hours commits +32%" },
  { name: "Team Aurora", score: 55, risk: "low", signal: "On-track" },
  { name: "Team Atlas", score: 71, risk: "medium", signal: "Meetings exceed target" },
];

export function ManagerView() {
  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Team Stress Heatmap</h2>
          <p className="panel__subtitle">Anonymized scoring with workload signals and recent trend deltas.</p>
        </div>
      </div>

      <div className="heatmap">
        {TEAM_CELLS.map((cell) => (
          <div key={cell.name} className="heatmap-tile" data-risk={cell.risk}>
            <strong>{cell.name}</strong>
            <p className="metric-value" style={{ fontSize: "1.75rem" }}>{cell.score}</p>
            <p className="list-item__caption">{cell.signal}</p>
          </div>
        ))}
      </div>

      <div className="card-stack">
        <div className="panel__header" style={{ padding: 0 }}>
          <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Burnout alerts</h3>
          <span className="chip chip--high">2 critical</span>
        </div>
        <div className="list">
          <div className="list-item" style={{ alignItems: "flex-start" }}>
            <div>
              <strong>Project Horizon</strong>
              <p className="list-item__caption">Sprint load 18% above threshold for 3 consecutive days.</p>
            </div>
            <span className="chip chip--high">Urgent</span>
          </div>
          <div className="list-item" style={{ alignItems: "flex-start" }}>
            <div>
              <strong>Commit Load</strong>
              <p className="list-item__caption">After-hours commits detected for 3 engineers this week.</p>
            </div>
            <span className="chip chip--medium">Review</span>
          </div>
        </div>
        <p className="caption">Next best action: Shift QA regression to Team Aurora and freeze late commits after 8 PM.</p>
      </div>
    </div>
  );
}
