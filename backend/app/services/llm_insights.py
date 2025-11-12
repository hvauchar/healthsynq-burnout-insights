from __future__ import annotations

from datetime import datetime
from statistics import mean
from typing import List, Optional

from fastapi import HTTPException, status

from app.models.schemas import AIInsightResponse, InsightAlert
from app.services.stress_service import DATA_REPOSITORY


def _clean_mean(values: List[Optional[float]]) -> Optional[float]:
    filtered = [value for value in values if value is not None]
    if not filtered:
        return None
    return float(mean(filtered))


class LLMInsightService:
    def __init__(self) -> None:
        self._repo = DATA_REPOSITORY

    def generate_insights(self, employee_id: str) -> AIInsightResponse:
        profile = self._repo.get_profile(employee_id)
        snapshots = self._repo.get_daily_snapshots(employee_id)
        latest = self._repo.get_latest_snapshot(employee_id)

        if profile is None or not snapshots or latest is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Insights unavailable for employee")

        recent_window = snapshots[-7:]
        sleep_quality = _clean_mean([
            snapshot.biometric.sleep_quality_score if snapshot.biometric else None
            for snapshot in recent_window
        ])
        sleep_duration = _clean_mean([
            snapshot.biometric.sleep_duration_hours if snapshot.biometric else None
            for snapshot in recent_window
        ])
        hrv_recent = _clean_mean([
            snapshot.biometric.hrv_ms if snapshot.biometric else None
            for snapshot in recent_window
        ])
        resting_recent = _clean_mean([
            snapshot.biometric.resting_heart_rate_bpm if snapshot.biometric else None
            for snapshot in recent_window
        ])
        after_hours_avg = _clean_mean([
            snapshot.behavioral.after_hours_minutes if snapshot.behavioral else None
            for snapshot in recent_window
        ])
        weekend_work_total = sum(
            snapshot.behavioral.weekend_work_minutes or 0 for snapshot in recent_window if snapshot.behavioral
        )
        screen_time_avg = _clean_mean([
            snapshot.behavioral.screen_time_hours if snapshot.behavioral else None
            for snapshot in recent_window
        ])

        stress_score = latest.stress_score
        persona = profile.persona
        gender = profile.demographics.gender.lower()

        overall_wellbeing = self._compose_overall_summary(
            stress_score=stress_score,
            sleep_quality=sleep_quality,
            sleep_duration=sleep_duration,
            hrv=hrv_recent,
            after_hours=after_hours_avg,
            persona=persona,
        )

        alerts = self._compile_alerts(
            stress_score=stress_score,
            sleep_quality=sleep_quality,
            sleep_duration=sleep_duration,
            hrv=hrv_recent,
            resting_hr=resting_recent,
            after_hours=after_hours_avg,
            weekend_work=weekend_work_total,
            gender=gender,
        )

        recommendations = self._craft_recommendations(
            stress_score=stress_score,
            sleep_duration=sleep_duration,
            after_hours=after_hours_avg,
            screen_time=screen_time_avg,
            hrv=hrv_recent,
            gender=gender,
        )

        return AIInsightResponse(
            employee_id=employee_id,
            generated_at=datetime.utcnow(),
            overall_wellbeing=overall_wellbeing,
            alerts=alerts,
            recommendations=recommendations,
        )

    @staticmethod
    def _compose_overall_summary(
        *,
        stress_score: float,
        sleep_quality: Optional[float],
        sleep_duration: Optional[float],
        hrv: Optional[float],
        after_hours: Optional[float],
        persona: str,
    ) -> str:
        if stress_score >= 85:
            tone = "is in a critical overload zone"
        elif stress_score >= 70:
            tone = "is showing elevated strain"
        elif stress_score >= 55:
            tone = "is hovering in a watch zone"
        else:
            tone = "is tracking healthy"

        details: List[str] = [f"Current stress index {stress_score:.0f} {tone} for the {persona.lower()} persona."]

        if sleep_duration is not None:
            if sleep_duration < 5.5:
                details.append(f"Sleep opportunity is only {sleep_duration:.1f}h on average — recovery is constrained.")
            elif sleep_duration < 6.5:
                details.append(f"Sleep is holding at {sleep_duration:.1f}h; continue prioritizing wind-down rituals.")
            else:
                details.append(f"Sleep duration at {sleep_duration:.1f}h is supporting stable recovery.")

        if sleep_quality is not None:
            if sleep_quality < 45:
                details.append("Sleep quality scores remain suppressed, indicating fragmented rest.")
            elif sleep_quality > 75:
                details.append("Sleep quality is resilient even with current workload.")

        if hrv is not None:
            if hrv < 45:
                details.append("HRV depression suggests sympathetic overdrive — recovery blocks are essential today.")
            elif hrv > 60:
                details.append("HRV stability signals good autonomic balance.")

        if after_hours is not None and after_hours > 90:
            details.append("After-hours activity continues to climb; enforce sharper work boundaries tonight.")

        return " ".join(details)

    @staticmethod
    def _compile_alerts(
        *,
        stress_score: float,
        sleep_quality: Optional[float],
        sleep_duration: Optional[float],
        hrv: Optional[float],
        resting_hr: Optional[float],
        after_hours: Optional[float],
        weekend_work: float,
        gender: str,
    ) -> List[InsightAlert]:
        alerts: List[InsightAlert] = []

        if stress_score >= 85:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="Critical stress escalation",
                    detail="Stress index breached 85 — immediate load reduction and manager support recommended.",
                )
            )
        elif stress_score >= 70:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="Stress trend in warning zone",
                    detail="Stress index above 70 — monitor daily and plan recovery micro-moments.",
                )
            )

        if after_hours is not None and after_hours > 120:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="After-hours workload spike",
                    detail="Average after-hours work exceeds 2 hours per day — negotiate scope and shut down earlier.",
                )
            )

        if weekend_work > 180:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="Weekend work is draining recovery",
                    detail="Sustained weekend work is eroding rest; lock one full recovery day this week.",
                )
            )

        if sleep_duration is not None and sleep_duration < 5.5:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="Sleep debt warning",
                    detail="Average sleep dipped below 5.5h — prioritise lights-out routines and reduce screen time before bed.",
                )
            )

        if gender == "female":
            if hrv is not None and hrv < 45:
                alerts.append(
                    InsightAlert(
                        category="women",
                        headline="Cycle-sensitive recovery drop",
                        detail="HRV suppression aligns with high symptom days — soften schedule and enable flexible stand-up coverage.",
                    )
                )
            if resting_hr is not None and resting_hr > 70:
                alerts.append(
                    InsightAlert(
                        category="women",
                        headline="Elevated resting heart rate",
                        detail="RHR elevation signals compounded fatigue; add restorative breaks and consult healthcare guidance if persistent.",
                    )
                )

        if not alerts:
            alerts.append(
                InsightAlert(
                    category="generic",
                    headline="Stable wellbeing",
                    detail="No high-risk patterns detected today — keep reinforcing protective habits.",
                )
            )

        return alerts

    @staticmethod
    def _craft_recommendations(
        *,
        stress_score: float,
        sleep_duration: Optional[float],
        after_hours: Optional[float],
        screen_time: Optional[float],
        hrv: Optional[float],
        gender: str,
    ) -> List[str]:
        recommendations: List[str] = []

        if stress_score >= 80:
            recommendations.append("Block the next 90 minutes as no-meeting deep recovery and delegate urgent escalations.")
        elif stress_score >= 60:
            recommendations.append("Schedule two 15-minute breathing or stretch resets to keep stress from spiking.")

        if sleep_duration is not None and sleep_duration < 6:
            recommendations.append("Protect an earlier shutdown tonight and skip screens 45 minutes before bed to reclaim sleep depth.")

        if after_hours is not None and after_hours > 90:
            recommendations.append("Auto-decline post-7pm invites and align on next-day priorities during afternoon check-ins.")

        if screen_time is not None and screen_time > 10:
            recommendations.append("Convert at least one meeting to async and insert a daylight walk to reduce cumulative screen strain.")

        if gender == "female" and hrv is not None and hrv < 50:
            recommendations.append("Shift demanding collaboration to later in the week and allow for restorative focus sprints during symptom peaks.")

        if not recommendations:
            recommendations.append("Maintain current rituals — capture what is working so the team can replicate it.")

        return recommendations[:4]
