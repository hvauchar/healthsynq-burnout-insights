import { useEffect, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { ManagerDashboardResponse, ManagerView } from "../views/ManagerView";
import { ManagerInsightsView } from "../views/ManagerInsightsView";

export function ManagerPage() {
  const { auth } = useAuth();
  const [dashboard, setDashboard] = useState<ManagerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setDashboard(null);
      setError("Sign in with a manager account to view this dashboard.");
      setLoading(false);
      return;
    }

    if (auth.role !== "manager") {
      setDashboard(null);
      setError("Manager access required to view this dashboard.");
      setLoading(false);
      return;
    }

    const { employeeId, token } = auth;
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/manager/${employeeId}/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load manager dashboard (status ${response.status}).`);
        }

        const payload: ManagerDashboardResponse = await response.json();
        setDashboard(payload);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        console.error(err);
        const message = err instanceof Error ? err.message : "Unable to load manager dashboard.";
        setDashboard(null);
        setError(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => controller.abort();
  }, [auth]);

  const aiInsights = dashboard?.ai_insights ?? null;

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Manager Dashboard</h1>
        <p className="page-subtitle">
          Monitor stress, workload, and recovery trends across the team so you can intervene before burnout takes hold.
        </p>
      </header>

      <div className="page-grid">
        <ManagerView dashboard={dashboard} loading={loading} error={error} />
        <ManagerInsightsView insights={aiInsights} loading={loading} error={error} />
      </div>
    </section>
  );
}
