from __future__ import annotations

from datetime import datetime
from pathlib import Path
from statistics import mean
from typing import Any, Dict, Iterable, List, Mapping, Optional

from fastapi import HTTPException, status
from openai.types.chat import ChatCompletionMessageParam
import yaml

from app.models.schemas import AIInsightResponse, InsightAlert
from app.services.llm_gateway import LLMGatewayError, WellbeingLLMGateway
from app.services.stress_service import DATA_REPOSITORY
PROMPT_STORE_PATH = Path(__file__).resolve().parents[1] / "core" / "prompt_store.yaml"

_DEFAULT_WELLBEING_PROMPT = (
    "You are a wellbeing analyst assessing burnout risk for an employee. Review the metrics and create:\n"
    "1. An empathetic summary tying back to the numeric signals.\n"
    "2. Up to three alerts with categories (generic or women) and concise supporting detail.\n"
    "3. Three short recommendations that are specific and actionable.\n\n"
    "Respond with a single JSON object shaped exactly as:\n"
    "{\n"
    '  "overall_wellbeing": "string",\n'
    '  "alerts": [\n'
    '    {"category": "generic|women", "headline": "string", "detail": "string"}\n'
    "  ],\n"
    '  "recommendations": ["string"]\n'
    "}\n\n"
    "Rules:\n"
    "- Do not include text outside the JSON object.\n"
    "- The summary should be 2-3 sentences and must cite the metrics when possible.\n"
    "- Each alert headline must be under 12 words and the detail under 35 words.\n"
    '- Use the category "women" only if the gender is female and the insight is gender-specific.\n'
    "- Recommendations should be under 30 words each and reflect the data provided."
)

_PROMPT_DEFAULTS: Dict[str, str] = {"wellbeing_insight_prompt": _DEFAULT_WELLBEING_PROMPT}
_PROMPT_CACHE: Optional[Dict[str, str]] = None


def _load_prompt(key: str) -> str:
    global _PROMPT_CACHE
    if _PROMPT_CACHE is None:
        try:
            with PROMPT_STORE_PATH.open("r", encoding="utf-8") as handle:
                raw_data = yaml.safe_load(handle) or {}
        except FileNotFoundError:
            raw_data = {}
        except yaml.YAMLError as exc:  # pragma: no cover - malformed yaml
            print(f"Failed to parse prompt store: {exc}")
            raw_data = {}
        if not isinstance(raw_data, dict):
            raw_data = {}
        _PROMPT_CACHE = {str(k): str(v) for k, v in raw_data.items() if isinstance(k, str) and isinstance(v, str)}
    default = _PROMPT_DEFAULTS.get(key, "")
    return (_PROMPT_CACHE or {}).get(key, default)


def _clean_mean(values: List[Optional[float]]) -> Optional[float]:
    filtered = [value for value in values if value is not None]
    if not filtered:
        return None
    return float(mean(filtered))


class LLMInsightService:
    def __init__(self) -> None:
        self._repo = DATA_REPOSITORY
        self._llm_gateway = WellbeingLLMGateway()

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
        display_name = profile.demographics.name
        gender = profile.demographics.gender.lower()

        fallback_overall = self._compose_overall_summary(
            stress_score=stress_score,
            sleep_quality=sleep_quality,
            sleep_duration=sleep_duration,
            hrv=hrv_recent,
            after_hours=after_hours_avg,
            persona=persona,
        )

        fallback_alerts = self._compile_alerts(
            stress_score=stress_score,
            sleep_quality=sleep_quality,
            sleep_duration=sleep_duration,
            hrv=hrv_recent,
            resting_hr=resting_recent,
            after_hours=after_hours_avg,
            weekend_work=weekend_work_total,
            gender=gender,
        )

        fallback_recommendations = self._craft_recommendations(
            stress_score=stress_score,
            sleep_duration=sleep_duration,
            after_hours=after_hours_avg,
            screen_time=screen_time_avg,
            hrv=hrv_recent,
            gender=gender,
        )

        overall_wellbeing = fallback_overall
        alerts = fallback_alerts
        recommendations = fallback_recommendations

        try:
            messages = self._build_llm_messages(
                employee_id=employee_id,
                persona=persona,
                gender=gender,
                stress_score=stress_score,
                sleep_quality=sleep_quality,
                sleep_duration=sleep_duration,
                hrv=hrv_recent,
                resting_hr=resting_recent,
                after_hours=after_hours_avg,
                weekend_work=weekend_work_total,
                screen_time=screen_time_avg,
                latest_timestamp=latest.timestamp,
            )
            llm_payload = self._llm_gateway.generate_wellbeing_insights(messages)
            overall_candidate, alert_candidates, recommendation_candidates = self._parse_llm_payload(
                llm_payload,
                gender=gender,
            )
            if overall_candidate:
                overall_wellbeing = overall_candidate
            if alert_candidates:
                alerts = alert_candidates
            if recommendation_candidates:
                recommendations = recommendation_candidates
        except LLMGatewayError as err:  # pragma: no cover - depends on remote LLM
            print(f"LLM insight generation failed, using heuristic fallback: {err}")

        return AIInsightResponse(
            employee_id=employee_id,
            generated_at=datetime.utcnow(),
            overall_wellbeing=overall_wellbeing,
            alerts=alerts,
            recommendations=recommendations,
            persona=persona,
            name=display_name,
        )

    def _build_llm_messages(
        self,
        *,
        employee_id: str,
        persona: str,
        gender: str,
        stress_score: float,
        sleep_quality: Optional[float],
        sleep_duration: Optional[float],
        hrv: Optional[float],
        resting_hr: Optional[float],
        after_hours: Optional[float],
        weekend_work: float,
        screen_time: Optional[float],
        latest_timestamp: datetime,
    ) -> List[ChatCompletionMessageParam]:
        metric_lines = [
            f"Employee id: {employee_id}",
            f"Persona: {persona}",
            f"Gender: {gender}",
            f"Current stress score: {stress_score:.1f}",
            f"Latest snapshot timestamp (UTC): {latest_timestamp.isoformat()}",
        ]

        if sleep_duration is not None:
            metric_lines.append(f"Average sleep duration (7d): {sleep_duration:.2f} hours")
        if sleep_quality is not None:
            metric_lines.append(f"Average sleep quality score (7d): {sleep_quality:.1f} / 100")
        if hrv is not None:
            metric_lines.append(f"Average HRV (7d): {hrv:.1f} ms")
        if resting_hr is not None:
            metric_lines.append(f"Average resting heart rate (7d): {resting_hr:.1f} bpm")
        if after_hours is not None:
            metric_lines.append(f"Average after-hours work (7d): {after_hours:.0f} minutes per day")
        if screen_time is not None:
            metric_lines.append(f"Average screen time (7d): {screen_time:.1f} hours per day")
        metric_lines.append(f"Weekend work minutes aggregated (7d): {weekend_work:.0f}")

        instructions = _load_prompt("wellbeing_insight_prompt").strip()

        payload = "\n".join(metric_lines)

        return [
            {"role": "system", "content": "You are an AI coach preventing employee burnout through precise analytics."},
            {"role": "user", "content": f"{instructions}\n\nMetrics:\n{payload}"},
        ]

    @staticmethod
    def _parse_llm_payload(
        payload: Mapping[str, Any],
        *,
        gender: str,
    ) -> tuple[str, List[InsightAlert], List[str]]:
        overall_text = str(payload.get("overall_wellbeing", "")).strip()

        alert_candidates: List[InsightAlert] = []
        raw_alerts = payload.get("alerts", [])
        if isinstance(raw_alerts, Iterable) and not isinstance(raw_alerts, (str, bytes)):
            for raw in raw_alerts:
                if not isinstance(raw, Mapping):
                    continue
                category = str(raw.get("category", "generic")).lower()
                if category not in {"generic", "women"}:
                    category = "generic"
                if category == "women" and gender != "female":
                    continue
                headline = str(raw.get("headline", "")).strip()
                detail = str(raw.get("detail", "")).strip()
                if headline and detail:
                    alert_candidates.append(InsightAlert(category=category, headline=headline, detail=detail))

        recommendation_candidates: List[str] = []
        raw_recs = payload.get("recommendations", [])
        if isinstance(raw_recs, Iterable) and not isinstance(raw_recs, (str, bytes)):
            for item in raw_recs:
                if isinstance(item, str) and item.strip():
                    recommendation_candidates.append(item.strip())

        # Trim to expected lengths
        if len(alert_candidates) > 3:
            alert_candidates = alert_candidates[:3]
        if len(recommendation_candidates) > 4:
            recommendation_candidates = recommendation_candidates[:4]

        return overall_text, alert_candidates, recommendation_candidates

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
