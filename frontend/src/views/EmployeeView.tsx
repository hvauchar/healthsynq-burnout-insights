export function EmployeeView() {
  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Stress Pulse</h2>
          <p className="panel__subtitle">Score spiked 6 pts overnight driven by late commits and short sleep.</p>
        </div>
        <span className="chip chip--high">High</span>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <p className="metric-title">Stress Score</p>
          <p className="metric-value">72</p>
          <p className="metric-trend metric-trend--up">↑ 6 vs yesterday</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Screen Time</p>
          <p className="metric-value">9h 15m</p>
          <p className="metric-trend">Focus 3h • Meetings 4h</p>
        </div>
        <div className="metric-card">
          <p className="metric-title">Wellness Streak</p>
          <p className="metric-value">5 days</p>
          <p className="metric-trend metric-trend--down">Goal 7 days</p>
        </div>
      </div>

      <div className="card-stack">
        <div className="list-item" style={{ alignItems: "flex-start" }}>
          <div>
            <strong>Immediate</strong>
            <p className="list-item__caption">Take a 15-minute breathing break now to lower heart rate.</p>
          </div>
          <span className="chip chip--medium">Action</span>
        </div>
        <div className="list-item" style={{ alignItems: "flex-start" }}>
          <div>
            <strong>Schedule</strong>
            <p className="list-item__caption">Move backlog refinement to Friday morning to protect deep work.</p>
          </div>
          <span className="chip chip--low">Planned</span>
        </div>
        <div className="list-item" style={{ alignItems: "flex-start" }}>
          <div>
            <strong>Long-term</strong>
            <p className="list-item__caption">Set an evening shutdown reminder at 22:00 to stabilize sleep.</p>
          </div>
          <span className="chip chip--low">Queued</span>
        </div>
      </div>

      <div>
        <h3 className="panel__title" style={{ fontSize: "1.05rem" }}>Screen-time timeline</h3>
        <div className="timeline">
          <span className="timeline-item">08:00 Focus block</span>
          <span className="timeline-item">10:30 Stand-ups</span>
          <span className="timeline-item">13:00 Lunch reset</span>
          <span className="timeline-item">15:30 Pairing</span>
          <span className="timeline-item">19:00 Daily wrap</span>
        </div>
      </div>
    </div>
  );
}
