import { OrganizationView } from "../views/OrganizationView";

const INITIATIVES = [
  {
    name: "AI Lab Reset Weeks",
    progress: 62,
    owner: "PeopleOps",
  },
  {
    name: "Org-wide Focus Friday",
    progress: 48,
    owner: "Productivity Guild",
  },
];

export function OrganizationPage() {
  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Organization Intelligence</h1>
        <p className="page-subtitle">
          Track macro wellness trends, monitor department health, and inspect
          engagement levers that sustain resilient teams.
        </p>
      </header>

      <div className="page-grid">
        <OrganizationView />
        <div className="panel">
          <div className="panel__header">
            <h2 className="panel__title">Strategic Programs</h2>
            <span className="chip chip--low">In flight</span>
          </div>
          <div className="card-stack">
            {INITIATIVES.map((item) => (
              <div key={item.name} className="list-item" style={{ alignItems: "flex-start" }}>
                <div>
                  <strong>{item.name}</strong>
                  <p className="list-item__caption">Owner: {item.owner}</p>
                  <div className="progress" aria-hidden>
                    <span style={{ width: `${item.progress}%` }} />
                  </div>
                  <p className="caption">{item.progress}% completion</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
