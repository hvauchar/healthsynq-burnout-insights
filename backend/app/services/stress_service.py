from datetime import datetime, timedelta
from hashlib import sha256
from typing import List

from app.models.schemas import (
    EmployeeListEntry,
    EmployeeDemographics,
    EmployeeProfileSummary,
    ManagerDashboardResponse,
    ManagerTeamStress,
    OrganizationDashboardResponse,
    OrganizationDrilldown,
    StressScoreResponse,
    StressTrendPoint,
)


def _make_profile(
    *,
    name: str,
    age: int,
    gender: str,
    height_cm: int,
    height_imperial: str,
    weight_kg: int,
    weight_imperial: str,
    persona: str,
    overview: str,
) -> EmployeeProfileSummary:
    demographics = EmployeeDemographics(
        name=name,
        age=age,
        gender=gender,
        height_cm=height_cm,
        height_imperial=height_imperial,
        weight_kg=weight_kg,
        weight_imperial=weight_imperial,
    )
    return EmployeeProfileSummary(persona=persona, overview=overview, demographics=demographics)


EMPLOYEE_PROFILES = {
    "alex-chen": {
        "profile": _make_profile(
            name="Alex Chen",
            age=32,
            gender="Male",
            height_cm=175,
            height_imperial="5 ft 9 in",
            weight_kg=82,
            weight_imperial="181 lbs",
            persona="Stressed & Overworked",
            overview=
            "Senior developer clocking 10+ hour days with slipping recovery and declining mental health markers.",
        ),
        "trend_scores": [69, 72, 74, 77, 79, 82, 84],
        "screen_time_minutes": 610,
    },
    "jordan-smith": {
        "profile": _make_profile(
            name="Jordan Smith",
            age=29,
            gender="Male",
            height_cm=180,
            height_imperial="5 ft 11 in",
            weight_kg=75,
            weight_imperial="165 lbs",
            persona="Balanced & Healthy",
            overview="Project coordinator with strong boundaries and consistent wellness rituals.",
        ),
        "trend_scores": [54, 55, 53, 52, 51, 50, 49],
        "screen_time_minutes": 360,
    },
    "priya-patel": {
        "profile": _make_profile(
            name="Priya Patel",
            age=35,
            gender="Female",
            height_cm=163,
            height_imperial="5 ft 4 in",
            weight_kg=58,
            weight_imperial="128 lbs",
            persona="Cycle-affected with Variable Stress",
            overview="Product manager usually balanced yet experiences cycle-linked stress fluctuations.",
        ),
        "trend_scores": [58, 56, 61, 64, 60, 63, 67],
        "screen_time_minutes": 420,
    },
}


class StressAnalyticsService:
    def get_profile(self, employee_id: str) -> EmployeeProfileSummary | None:
        entry = EMPLOYEE_PROFILES.get(employee_id)
        if entry:
            return entry["profile"]
        return None

    def list_employees(self) -> List[EmployeeListEntry]:
        return [
            EmployeeListEntry(employee_id=employee_id, profile=payload["profile"])
            for employee_id, payload in EMPLOYEE_PROFILES.items()
        ]

    def compute_employee_stress(self, employee_id: str) -> StressScoreResponse:
        now = datetime.utcnow()
        employee_data = EMPLOYEE_PROFILES.get(employee_id)

        if employee_data:
            scores = employee_data["trend_scores"]
            screen_time = employee_data["screen_time_minutes"]
            profile = employee_data["profile"]
        else:
            scores = [60 + i * 3 for i in range(7)]
            screen_time = 450
            profile = _make_profile(
                name=employee_id,
                age=0,
                gender="Unspecified",
                height_cm=0,
                height_imperial="",
                weight_kg=0,
                weight_imperial="",
                persona="Unregistered",
                overview="Profile not found in sample dataset.",
            )

        horizon = len(scores)
        trend: List[StressTrendPoint] = [
            StressTrendPoint(timestamp=now - timedelta(days=horizon - idx - 1), score=score)
            for idx, score in enumerate(scores)
        ]
        latest_score = trend[-1].score
        priority = self._classify_priority(latest_score)
        return StressScoreResponse(
            employee_id=employee_id,
            stress_score=latest_score,
            priority=priority,
            trend=trend,
            screen_time_minutes=screen_time,
            profile=profile,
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
