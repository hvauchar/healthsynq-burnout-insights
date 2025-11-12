import { EmployeeView } from "../views/EmployeeView";

const DEEP_WORK_WINDOWS = [
  { slot: "09:00 - 11:00", label: "Focus block" },
  { slot: "13:30 - 15:00", label: "Code review" },
  { slot: "20:00", label: "Digital sunset" },
];

export function EmployeePage() {
  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Employee Pulse</h1>
        <p className="page-subtitle">
          Stay ahead of burnout with real-time stress telemetry, adaptive
          recommendations, and a clear view of your wellness streak.
        </p>
      </header>

      <div className="page-grid">
        <EmployeeView />

        <div className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Focus Planner</h2>
            <span className="chip chip--medium">Next 24 hours</span>
          </div>
          <p className="panel__subtitle">
            Suggested deep work windows avoid meeting congestion and align with
            your circadian rhythm.
          </p>
          <div className="list">
            {DEEP_WORK_WINDOWS.map((window) => (
              <div key={window.slot} className="list-item">
                <div>
                  <strong>{window.slot}</strong>
                  <p className="list-item__caption">{window.label}</p>
                </div>
                <span className="chip">Booked</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
