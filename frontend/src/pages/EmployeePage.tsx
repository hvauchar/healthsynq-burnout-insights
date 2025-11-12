import { useEffect, useState } from "react";

import {
  EmployeeProfileSummary,
  EmployeeView,
  EngagementResponse,
  StressResponse,
} from "../views/EmployeeView";

const DEEP_WORK_WINDOWS = [
  { slot: "09:00 - 11:00", label: "Focus block" },
  { slot: "13:30 - 15:00", label: "Code review" },
  { slot: "20:00", label: "Digital sunset" },
];

type EmployeeListEntry = {
  employee_id: string;
  profile: EmployeeProfileSummary;
};

export function EmployeePage() {
  const [employees, setEmployees] = useState<EmployeeListEntry[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [stress, setStress] = useState<StressResponse | undefined>();
  const [engagement, setEngagement] = useState<EngagementResponse | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadEmployees() {
      try {
        const response = await fetch("/api/employees");
        if (!response.ok) {
          throw new Error(`Roster request failed: ${response.status}`);
        }
        const data: EmployeeListEntry[] = await response.json();
        setEmployees(data);
        setError(null);
        if (data.length > 0) {
          setSelectedEmployee(data[0].employee_id);
        }
      } catch (err) {
        console.error(err);
        setError("Could not load employee roster.");
      }
    }

    loadEmployees();
  }, []);

  useEffect(() => {
    if (!selectedEmployee) return;

    async function loadEmployeeDetails(id: string) {
      try {
        setLoading(true);
        setError(null);
        const [stressRes, engagementRes] = await Promise.all([
          fetch(`/api/employee/${id}/stress`),
          fetch(`/api/employee/${id}/recommendations`),
        ]);

        if (!stressRes.ok) {
          throw new Error(`Stress request failed: ${stressRes.status}`);
        }
        if (!engagementRes.ok) {
          throw new Error(`Recommendations request failed: ${engagementRes.status}`);
        }

        const stressJson: StressResponse = await stressRes.json();
        const engagementJson: EngagementResponse = await engagementRes.json();
        setStress(stressJson);
        setEngagement(engagementJson);
      } catch (err) {
        console.error(err);
        setError("Unable to load employee data.");
        setStress(undefined);
        setEngagement(undefined);
      } finally {
        setLoading(false);
      }
    }

    loadEmployeeDetails(selectedEmployee);
  }, [selectedEmployee]);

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
        <div className="panel" style={{ gap: "0.75rem" }}>
          <div className="panel__header">
            <div>
              <h2 className="panel__title">Roster</h2>
              <p className="panel__subtitle">Choose an employee persona to explore tailored insights.</p>
            </div>
          </div>
          <div className="list" style={{ gap: "0.75rem" }}>
            {employees.map((employee) => {
              const isActive = employee.employee_id === selectedEmployee;
              return (
                <button
                  key={employee.employee_id}
                  type="button"
                  className={`roster-item${isActive ? " roster-item--active" : ""}`}
                  onClick={() => setSelectedEmployee(employee.employee_id)}
                >
                  <div className="roster-item__body">
                    <strong>{employee.profile.demographics.name}</strong>
                    <p className="caption">{employee.profile.persona}</p>
                  </div>
                  <span className="chip">{employee.profile.demographics.age} yrs</span>
                </button>
              );
            })}
            {employees.length === 0 && !error && (
              <div className="roster-item" style={{ cursor: "default" }}>
                <p className="caption">Retrieving employee roster…</p>
              </div>
            )}
            {error && (
              <div className="roster-item" role="alert" style={{ cursor: "default" }}>
                <p className="caption">{error}</p>
              </div>
            )}
          </div>
        </div>

        <EmployeeView
          stress={stress}
          engagement={engagement}
          loading={loading && !!selectedEmployee}
          error={error}
        />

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
