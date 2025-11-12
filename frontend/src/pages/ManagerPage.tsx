import { ManagerView } from "../views/ManagerView";

const ALERTS = [
  {
    title: "Phoenix Squad",
    message: "Late commits up 38% — rebalance code review rotation.",
  },
  {
    title: "Horizon Feature Team",
    message: "Meeting load above target for 4 engineers this week.",
  },
];

export function ManagerPage() {
  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Manager Heatmap</h1>
        <p className="page-subtitle">
          Balance workloads with anonymized insights, surface burnout risks, and
          coordinate interventions before stress becomes systemic.
        </p>
      </header>

      <div className="page-grid">
        <ManagerView />
        <div className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Escalations</h2>
            <span className="chip chip--high">Action Needed</span>
          </div>
          <div className="card-stack">
            {ALERTS.map((alert) => (
              <div key={alert.title} className="list-item" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{alert.title}</strong>
                  <p className="list-item__caption">{alert.message}</p>
                </div>
                <span className="chip chip--medium">Review</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
