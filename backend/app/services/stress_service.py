from datetime import datetime, timedelta
from hashlib import sha256
from typing import List

from app.models.schemas import (
    EmployeeDemographics,
    EmployeeListEntry,
    EmployeeProfileSummary,
    ManagerDashboardResponse,
    ManagerTeamStress,
    OrganizationDashboardResponse,
    OrganizationDrilldown,
    StressScoreResponse,
    StressTrendPoint,
)
from app.services.employee_data_loader import build_repository
from app.services.profile_registry import PROFILE_REGISTRY

DATA_REPOSITORY = build_repository(PROFILE_REGISTRY)


class StressAnalyticsService:
    def __init__(self) -> None:
        self._repo = DATA_REPOSITORY

    def get_profile(self, employee_id: str) -> EmployeeProfileSummary | None:
        return self._repo.get_profile(employee_id)

    def list_employees(self) -> List[EmployeeListEntry]:
        entries: List[EmployeeListEntry] = []
        for employee_id in self._repo.list_employee_ids():
            profile = self._repo.get_profile(employee_id)
            if profile:
                entries.append(EmployeeListEntry(employee_id=employee_id, profile=profile))
        return entries

    def compute_employee_stress(self, employee_id: str) -> StressScoreResponse:
        snapshots = self._repo.get_daily_snapshots(employee_id)
        profile = self._repo.get_profile(employee_id)

        if snapshots and profile:
            trend: List[StressTrendPoint] = [
                StressTrendPoint(timestamp=entry.timestamp, score=entry.stress_score)
                for entry in snapshots
            ]
            screen_time = snapshots[-1].screen_time_minutes
            latest_score = trend[-1].score
            biometric_trend = self._repo.as_biometric_trend(employee_id)
            behavioral_trend = self._repo.as_behavioral_trend(employee_id)
        else:
            now = datetime.utcnow()
            scores = [60 + i * 3 for i in range(7)]
            trend = [
                StressTrendPoint(timestamp=now - timedelta(days=len(scores) - idx - 1), score=score)
                for idx, score in enumerate(scores)
            ]
            latest_score = trend[-1].score
            screen_time = 450
            biometric_trend = []
            behavioral_trend = []
            if profile is None:
                profile = EmployeeProfileSummary(
                    persona="Unregistered",
                    overview="Profile not found in sample dataset.",
                    demographics=EmployeeDemographics(
                        name=employee_id,
                        age=0,
                        gender="Unspecified",
                        height_cm=0,
                        height_imperial="",
                        weight_kg=0,
                        weight_imperial="",
                    ),
                )

        priority = self._classify_priority(latest_score)
        return StressScoreResponse(
            employee_id=employee_id,
            stress_score=latest_score,
            priority=priority,
            trend=trend,
            screen_time_minutes=screen_time,
            profile=profile,
            biometric_trend=biometric_trend,
            behavioral_trend=behavioral_trend,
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
