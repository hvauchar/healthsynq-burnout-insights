from datetime import datetime, timedelta
from hashlib import sha256
from typing import Callable, List

from app.models.schemas import (
    EmployeeDemographics,
    EmployeeListEntry,
    EmployeeProfileSummary,
    MetricTrendPoint,
    ManagerAggregateSummary,
    ManagerAIInsights,
    ManagerDashboardResponse,
    ManagerTeamBreakdown,
    ManagerTeamStress,
    ManagerTrendSeries,
    OrganizationDashboardResponse,
    OrganizationDrilldown,
    StressScoreResponse,
    StressTrendPoint,
)
from app.services.employee_data_loader import DailySnapshot, build_repository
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
            collaboration_index = self._repo.get_collaboration_index(employee_id)
            overload_index = self._repo.get_overload_index(employee_id)
            collaboration_trend = [
                MetricTrendPoint(timestamp=timestamp, value=value)
                for timestamp, value in self._repo.get_collaboration_trend(employee_id)
            ]
            overload_trend = [
                MetricTrendPoint(timestamp=timestamp, value=value)
                for timestamp, value in self._repo.get_overload_trend(employee_id)
            ]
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
            collaboration_index = None
            overload_index = None
            collaboration_trend = []
            overload_trend = []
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
            collaboration_load_index=collaboration_index,
            digital_overload_index=overload_index,
            collaboration_trend=collaboration_trend,
            digital_overload_trend=overload_trend,
        )

    def get_manager_overview(self, manager_id: str) -> ManagerDashboardResponse:
        employee_ids = self._repo.list_employee_ids()
        team_heatmap: List[ManagerTeamStress] = []
        team_breakdown: List[ManagerTeamBreakdown] = []

        stress_scores: List[float] = []
        collaboration_scores: List[float] = []
        overload_scores: List[float] = []
        after_hours_values: List[float] = []
        weekend_work_values: List[float] = []
        focus_time_values: List[float] = []
        meetings_count_values: List[float] = []

        daily_aggregates: dict[datetime, dict[str, List[float]]] = {}

        for employee_id in employee_ids:
            snapshots = self._repo.get_daily_snapshots(employee_id)
            if not snapshots:
                continue

            latest_snapshot = snapshots[-1]
            priority = self._classify_priority(latest_snapshot.stress_score)
            risk_level = priority.lower()
            stress_scores.append(latest_snapshot.stress_score)

            team_heatmap.append(
                ManagerTeamStress(
                    team_member_id=employee_id,
                    anonymized_hash=self._anonymize_id(employee_id),
                    stress_score=float(round(latest_snapshot.stress_score, 1)),
                    risk_level=risk_level,
                )
            )

            profile = self._repo.get_profile(employee_id)
            display_name = (
                profile.demographics.name if profile else employee_id.replace("-", " ").title()
            )

            collaboration_index_raw = self._repo.get_collaboration_index(employee_id)
            overload_index_raw = self._repo.get_overload_index(employee_id)
            if collaboration_index_raw is not None:
                collaboration_scores.append(collaboration_index_raw)
            if overload_index_raw is not None:
                overload_scores.append(overload_index_raw)

            avg_after_hours = self._average_behavior_metric(snapshots, "after_hours_minutes")
            if avg_after_hours is not None:
                after_hours_values.append(avg_after_hours)
            avg_weekend_work = self._average_behavior_metric(snapshots, "weekend_work_minutes")
            if avg_weekend_work is not None:
                weekend_work_values.append(avg_weekend_work)
            avg_focus_time = self._average_behavior_metric(snapshots, "focus_time_blocks_hours")
            if avg_focus_time is not None:
                focus_time_values.append(avg_focus_time)
            avg_meetings = self._average_behavior_metric(snapshots, "teams_meetings_count")
            if avg_meetings is not None:
                meetings_count_values.append(avg_meetings)

            team_breakdown.append(
                ManagerTeamBreakdown(
                    employee_id=employee_id,
                    display_name=display_name,
                    stress_score=float(round(latest_snapshot.stress_score, 1)),
                    stress_priority=priority,
                    collaboration_index=self._round(collaboration_index_raw, 1),
                    digital_overload_index=self._round(overload_index_raw, 1),
                    after_hours_minutes=self._round(avg_after_hours, 1),
                    weekend_work_minutes=self._round(avg_weekend_work, 1),
                    focus_time_hours=self._round(avg_focus_time, 2),
                    meetings_count=self._round(avg_meetings, 2),
                )
            )

            for snapshot in snapshots[-21:]:
                key = snapshot.timestamp.replace(hour=12, minute=0, second=0, microsecond=0)
                bucket = daily_aggregates.setdefault(
                    key,
                    {
                        "stress": [],
                        "collaboration": [],
                        "overload": [],
                        "after_hours": [],
                    },
                )
                bucket["stress"].append(snapshot.stress_score)
                if snapshot.collaboration_index is not None:
                    bucket["collaboration"].append(snapshot.collaboration_index)
                if snapshot.overload_index is not None:
                    bucket["overload"].append(snapshot.overload_index)
                if snapshot.behavioral and snapshot.behavioral.after_hours_minutes is not None:
                    bucket["after_hours"].append(snapshot.behavioral.after_hours_minutes)

        headcount = len(team_breakdown)
        average_stress_value = self._mean(stress_scores) or 0.0
        aggregate_summary = ManagerAggregateSummary(
            headcount=headcount,
            high_risk_count=sum(1 for member in team_breakdown if member.stress_priority.lower() == "high"),
            average_stress_score=float(round(average_stress_value, 2)),
            average_collaboration_index=self._mean(collaboration_scores),
            average_digital_overload_index=self._mean(overload_scores),
            average_after_hours_minutes=self._mean(after_hours_values),
            average_weekend_work_minutes=self._mean(weekend_work_values),
            average_focus_time_hours=self._mean(focus_time_values),
            average_meetings_count=self._mean(meetings_count_values),
        )

        team_heatmap = sorted(team_heatmap, key=lambda entry: entry.stress_score, reverse=True)
        team_breakdown = sorted(team_breakdown, key=lambda entry: entry.stress_score, reverse=True)

        sorted_days = sorted(daily_aggregates.keys())
        trend_series: List[ManagerTrendSeries] = []
        metric_definitions = [
            ("stress", "Team stress", "score"),
            ("collaboration", "Collaboration load", "index"),
            ("overload", "Digital overload", "index"),
            ("after_hours", "After-hours minutes", "minutes"),
        ]
        if sorted_days:
            recent_days = sorted_days[-14:]
            for metric_key, label, unit in metric_definitions:
                points: List[MetricTrendPoint] = []
                for day in recent_days:
                    values = daily_aggregates[day].get(metric_key, [])
                    if not values:
                        continue
                    average_value = float(round(sum(values) / len(values), 2))
                    points.append(MetricTrendPoint(timestamp=day, value=average_value))
                if points:
                    trend_series.append(
                        ManagerTrendSeries(metric=metric_key, label=label, unit=unit, points=points)
                    )

        alerts: List[str] = []
        if aggregate_summary.high_risk_count:
            alerts.append(
                f"{aggregate_summary.high_risk_count} teammate(s) currently in high stress — schedule check-ins."
            )
        if aggregate_summary.average_after_hours_minutes and aggregate_summary.average_after_hours_minutes > 120:
            alerts.append("After-hours workload averaging above 2 hours per day — enforce shutdown blocks.")
        if aggregate_summary.average_weekend_work_minutes and aggregate_summary.average_weekend_work_minutes > 90:
            alerts.append("Weekend work exposure is high — block protected recovery time.")
        if (
            aggregate_summary.average_digital_overload_index
            and aggregate_summary.average_digital_overload_index > 70
        ):
            alerts.append("Digital overload index is critical — introduce screen-free buffers daily.")
        if not alerts:
            alerts.append("No critical burnout indicators detected this week. Keep reinforcing healthy cadences.")

        summary_parts: List[str] = [
            f"Average stress rests at {aggregate_summary.average_stress_score:.1f} across {aggregate_summary.headcount} teammates.",
        ]
        if aggregate_summary.high_risk_count:
            summary_parts.append(
                f"{aggregate_summary.high_risk_count} teammate(s) sit in the high-risk band and need immediate follow-up."
            )
        else:
            summary_parts.append("No teammates are currently flagged as high risk.")

        if aggregate_summary.average_collaboration_index is not None:
            summary_parts.append(
                f"Collaboration load averages {aggregate_summary.average_collaboration_index:.0f} on a 0-100 scale."
            )
        if aggregate_summary.average_digital_overload_index is not None:
            summary_parts.append(
                f"Digital overload index trends at {aggregate_summary.average_digital_overload_index:.0f}."
            )
        if aggregate_summary.average_after_hours_minutes is not None:
            after_hours_hours = aggregate_summary.average_after_hours_minutes / 60.0
            summary_parts.append(
                f"Teammates are logging roughly {after_hours_hours:.1f} hours after-hours per day on average."
            )
        if aggregate_summary.average_focus_time_hours is not None:
            summary_parts.append(
                f"Protected focus time averages {aggregate_summary.average_focus_time_hours:.1f} hours daily."
            )

        insight_alerts: List[str] = []
        recommendations: List[str] = []

        if aggregate_summary.high_risk_count:
            insight_alerts.append(
                f"{aggregate_summary.high_risk_count} teammates show sustained high stress and require rapid escalation."
            )
            recommendations.append("Schedule 1:1 decompression check-ins with high-risk teammates within 48 hours.")

        if (
            aggregate_summary.average_collaboration_index is not None
            and aggregate_summary.average_collaboration_index >= 65
        ):
            insight_alerts.append("Collaboration load is elevated and could erode focus time.")
            recommendations.append("Audit recurring meetings and hand off status updates asynchronously to trim collaboration load.")

        if (
            aggregate_summary.average_digital_overload_index is not None
            and aggregate_summary.average_digital_overload_index >= 65
        ):
            insight_alerts.append("Digital overload is trending high, indicating sustained screen fatigue.")
            recommendations.append("Institute daily screen-free buffers and rotate coverage for on-call messaging windows.")

        if (
            aggregate_summary.average_after_hours_minutes is not None
            and aggregate_summary.average_after_hours_minutes > 90
        ):
            insight_alerts.append("After-hours load exceeds 1.5 hours per day across the team.")
            recommendations.append("Set an evening shutdown protocol and auto-snooze team channels after 7 PM local time.")

        if (
            aggregate_summary.average_weekend_work_minutes is not None
            and aggregate_summary.average_weekend_work_minutes > 60
        ):
            insight_alerts.append("Weekend work remains elevated, risking long-term fatigue.")
            recommendations.append("Assign weekend pager rotation relief and reaffirm no-weekend-work guidelines in sprint planning.")

        if (
            aggregate_summary.average_focus_time_hours is not None
            and aggregate_summary.average_focus_time_hours < 1.5
        ):
            insight_alerts.append("Focus time is slipping below 90 minutes per day, limiting deep work.")
            recommendations.append("Block two-hour focus windows on shared calendars and shield them from meetings.")

        if (
            aggregate_summary.average_meetings_count is not None
            and aggregate_summary.average_meetings_count > 9
        ):
            insight_alerts.append("Meeting volume is above the healthy range, amplifying coordination overhead.")
            recommendations.append("Cap daily meetings at eight per teammate and consolidate stand-ups where possible.")

        if not insight_alerts:
            insight_alerts.append("Team wellbeing indicators remain within healthy thresholds this week.")
        if not recommendations:
            recommendations.append("Maintain current guardrails and continue monitoring daily telemetry.")

        ai_insights = ManagerAIInsights(
            generated_at=datetime.utcnow(),
            summary=" ".join(summary_parts),
            alerts=insight_alerts,
            recommendations=recommendations,
        )

        return ManagerDashboardResponse(
            manager_id=manager_id,
            team_heatmap=team_heatmap,
            burnout_alerts=alerts,
            aggregate_summary=aggregate_summary,
            trend_series=trend_series,
            team_breakdown=team_breakdown,
            ai_insights=ai_insights,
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
    def _round(value: float | None, digits: int = 2) -> float | None:
        if value is None:
            return None
        return float(round(value, digits))

    @staticmethod
    def _mean(values: List[float]) -> float | None:
        if not values:
            return None
        return float(round(sum(values) / len(values), 2))

    @staticmethod
    def _average_metric(
        snapshots: List[DailySnapshot],
        extractor: Callable[[DailySnapshot], float | None],
        window: int = 7,
    ) -> float | None:
        if not snapshots:
            return None
        values: List[float] = []
        for snapshot in snapshots[-window:]:
            value = extractor(snapshot)
            if value is None:
                continue
            values.append(float(value))
        return StressAnalyticsService._mean(values)

    def _average_behavior_metric(
        self,
        snapshots: List[DailySnapshot],
        attribute: str,
        window: int = 7,
    ) -> float | None:
        return self._average_metric(
            snapshots,
            lambda snap: getattr(snap.behavioral, attribute, None) if snap.behavioral else None,
            window,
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
