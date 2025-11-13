import { Link } from "react-router-dom";

const QUICK_LINKS = [
  {
    title: "Employee View",
    to: "/employee",
    description: "Track personal stress score, timeline, and wellness streaks.",
  },
  {
    title: "Manager View",
    to: "/manager",
    description: "Monitor anonymized team heatmaps and burnout alerts.",
  },
  {
    title: "Organization View",
    to: "/organization",
    description: "Review aggregate wellness, predictive risk, and engagement metrics.",
  },
];

export function LandingPage() {
  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">GE HealthCare Stress Intelligence Hub</h1>
        <p className="page-subtitle">
          Navigate across employee, manager, and organization dashboards to compare
          stress drivers, track interventions, and orchestrate proactive wellness
          programs tailored for GE HealthCare teams.
        </p>
      </header>

      <div className="page-grid" style={{ alignItems: "stretch" }}>
        <div className="hero-card">
          <h2>State of Well-being</h2>
          <p className="page-subtitle">
            HealthSynQ unifies biometric, behavioral, and productivity telemetry to
            surface actionable insights for GE HealthCare colleagues. Start with
            the view that matches your role.
          </p>
          <div className="timeline">
            <span className="timeline-item">Wellness Index 69.3</span>
            <span className="timeline-item">Org Risk: Moderate</span>
            <span className="timeline-item">Nudges Today: 42</span>
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Choose a workspace</h2>
          </div>
          <div className="card-stack">
            {QUICK_LINKS.map((item) => (
              <Link key={item.to} to={item.to} className="list-item" style={{ borderRadius: "16px" }}>
                <div>
                  <strong>{item.title}</strong>
                  <p className="list-item__caption">{item.description}</p>
                </div>
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
