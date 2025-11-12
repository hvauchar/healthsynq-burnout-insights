from datetime import datetime, timedelta
from hashlib import sha256
from typing import List

from app.models.schemas import (
    ManagerDashboardResponse,
    ManagerTeamStress,
    OrganizationDashboardResponse,
    OrganizationDrilldown,
    StressScoreResponse,
    StressTrendPoint,
)


class StressAnalyticsService:
    def compute_employee_stress(self, employee_id: str) -> StressScoreResponse:
        now = datetime.utcnow()
        trend: List[StressTrendPoint] = [
            StressTrendPoint(timestamp=now - timedelta(days=i), score=60 + i * 5)
            for i in reversed(range(7))
        ]
        priority = self._classify_priority(trend[-1].score)
        return StressScoreResponse(
            employee_id=employee_id,
            stress_score=trend[-1].score,
            priority=priority,
            trend=trend,
            screen_time_minutes=470,
        )

    def get_manager_overview(self, manager_id: str) -> ManagerDashboardResponse:
        team_heatmap = [
            ManagerTeamStress(
                team_member_id=f"member-{i}",
                anonymized_hash=self._anonymize_id(f"member-{i}"),
                stress_score=55 + i * 8,
                risk_level=self._classify_priority(55 + i * 8),
            )
            for i in range(1, 5)
        ]
        alerts = [
            "Team Phoenix trending to high stress due to late commits",
            "Project Horizon sprint workload exceeds capacity by 18%",
        ]
        return ManagerDashboardResponse(
            manager_id=manager_id,
            team_heatmap=team_heatmap,
            burnout_alerts=alerts,
        )

    def get_org_overview(self) -> OrganizationDashboardResponse:
        departments = [
            OrganizationDrilldown(department="Platform", wellness_index=68.4, predicted_risk=0.32),
            OrganizationDrilldown(department="AI Lab", wellness_index=61.0, predicted_risk=0.47),
            OrganizationDrilldown(department="Field Ops", wellness_index=74.2, predicted_risk=0.21),
        ]
        return OrganizationDashboardResponse(
            overall_wellness_index=69.3,
            predictive_risk_summary="Moderate burnout risk concentrated in AI Lab team over next 2 sprints.",
            departments=departments,
        )

    @staticmethod
    def _classify_priority(score: float) -> str:
        if score >= 75:
            return "High"
        if score >= 60:
            return "Medium"
        return "Low"

    @staticmethod
    def _anonymize_id(identifier: str) -> str:
        digest = sha256(identifier.encode()).hexdigest()
        return digest[:10]
