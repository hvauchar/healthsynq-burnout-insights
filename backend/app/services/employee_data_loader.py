from __future__ import annotations

import csv
from dataclasses import dataclass
from datetime import date, datetime, time
from pathlib import Path
from typing import Dict, List, Optional

from app.models.schemas import BiometricTrendPoint, BehavioralTrendPoint, EmployeeProfileSummary

DATA_DIR = Path(__file__).resolve().parents[3] / "employee-data"
BIOMETRIC_FILE = DATA_DIR / "biometric_data_november_2025.csv"
BEHAVIORAL_FILE = DATA_DIR / "behavioral_data_november_2025.csv"

EMPLOYEE_ID_ALIASES: Dict[str, str] = {
    "EMP001": "alex-chen",
    "EMP002": "jordan-smith",
    "EMP003": "priya-patel",
}

EMPLOYEE_NAME_ALIASES: Dict[str, str] = {
    "Alex Chen": "alex-chen",
    "Jordan Smith": "jordan-smith",
    "Priya Patel": "priya-patel",
}


@dataclass
class BiometricSample:
    date: date
    resting_heart_rate_bpm: Optional[float]
    avg_heart_rate_bpm: Optional[float]
    max_heart_rate_bpm: Optional[float]
    hrv_ms: Optional[float]
    sleep_duration_hours: Optional[float]
    deep_sleep_hours: Optional[float]
    rem_sleep_hours: Optional[float]
    light_sleep_hours: Optional[float]
    awake_time_hours: Optional[float]
    sleep_quality_score: Optional[float]


@dataclass
class BehavioralSample:
    date: date
    screen_time_hours: Optional[float]
    after_hours_minutes: Optional[float]
    weekend_work_minutes: Optional[float]
    teams_meetings_count: Optional[float]
    focus_time_blocks_hours: Optional[float]
    teams_active_hours: Optional[float]
    teams_calls_hours: Optional[float]
    teams_chat_messages: Optional[float]
    outlook_calendar_hours: Optional[float]
    outlook_meetings_scheduled: Optional[float]
    outlook_meeting_duration_avg_minutes: Optional[float]
    active_work_hours: Optional[float]
    keyboard_mouse_activity_minutes: Optional[float]


@dataclass
class DailySnapshot:
    timestamp: datetime
    stress_score: float
    screen_time_minutes: int
    biometric: Optional[BiometricSample]
    behavioral: Optional[BehavioralSample]
    collaboration_index: Optional[float]
    overload_index: Optional[float]


def _to_float(value: str | None) -> Optional[float]:
    if value is None:
        return None
    stripped = value.strip()
    if not stripped or stripped.upper() in {"N/A", "NA", "NONE"}:
        return None
    try:
        return float(stripped)
    except ValueError:
        return None


def _to_int(value: str | None) -> Optional[int]:
    float_value = _to_float(value)
    if float_value is None:
        return None
    return int(round(float_value))


def _parse_biometric_date(raw: str) -> date:
    return datetime.strptime(raw.strip(), "%d-%m-%Y").date()


def _parse_behavior_date(raw: str) -> date:
    return datetime.strptime(raw.strip(), "%Y-%m-%d").date()


class EmployeeDataRepository:
    def __init__(self, profiles: Dict[str, EmployeeProfileSummary]):
        self._profiles = profiles
        self._biometric = self._load_biometric()
        self._behavioral = self._load_behavioral()
        self._daily: Dict[str, List[DailySnapshot]] = {}
        self._build_daily_snapshots()

    def _load_biometric(self) -> Dict[str, Dict[date, BiometricSample]]:
        results: Dict[str, Dict[date, BiometricSample]] = {}
        if not BIOMETRIC_FILE.exists():
            return results
        with BIOMETRIC_FILE.open(newline="", encoding="utf-8") as handle:
            reader = csv.DictReader(handle)
            for row in reader:
                employee_raw = row.get("Employee_ID") or row.get("Employee_Name")
                if not employee_raw:
                    continue
                employee_id = EMPLOYEE_ID_ALIASES.get(employee_raw) or EMPLOYEE_NAME_ALIASES.get(employee_raw)
                if not employee_id:
                    continue
                sample_date = _parse_biometric_date(row["Date"])
                sample = BiometricSample(
                    date=sample_date,
                    resting_heart_rate_bpm=_to_float(row.get("Resting_Heart_Rate_BPM")),
                    avg_heart_rate_bpm=_to_float(row.get("Avg_Heart_Rate_BPM")),
                    max_heart_rate_bpm=_to_float(row.get("Max_Heart_Rate_BPM")),
                    hrv_ms=_to_float(row.get("HRV_MS")),
                    sleep_duration_hours=_to_float(row.get("Sleep_Duration_Hours")),
                    deep_sleep_hours=_to_float(row.get("Deep_Sleep_Hours")),
                    rem_sleep_hours=_to_float(row.get("REM_Sleep_Hours")),
                    light_sleep_hours=_to_float(row.get("Light_Sleep_Hours")),
                    awake_time_hours=_to_float(row.get("Awake_Time_Hours")),
                    sleep_quality_score=_to_float(row.get("Sleep_Quality_Score")),
                )
                results.setdefault(employee_id, {})[sample_date] = sample
        return results

    def _load_behavioral(self) -> Dict[str, Dict[date, BehavioralSample]]:
        results: Dict[str, Dict[date, BehavioralSample]] = {}
        if not BEHAVIORAL_FILE.exists():
            return results
        with BEHAVIORAL_FILE.open(newline="", encoding="utf-8") as handle:
            reader = csv.DictReader(handle)
            for row in reader:
                employee_raw = row.get("Employee_ID") or row.get("Employee_Name")
                if not employee_raw:
                    continue
                employee_id = EMPLOYEE_ID_ALIASES.get(employee_raw) or EMPLOYEE_NAME_ALIASES.get(employee_raw)
                if not employee_id:
                    continue
                sample_date = _parse_behavior_date(row["Date"])
                sample = BehavioralSample(
                    date=sample_date,
                    screen_time_hours=_to_float(row.get("Screen_Time_Hours")),
                    after_hours_minutes=_to_float(row.get("After_Hours_Activity_Minutes")),
                    weekend_work_minutes=_to_float(row.get("Weekend_Work_Minutes")),
                    teams_meetings_count=_to_float(row.get("Teams_Meetings_Count")),
                    focus_time_blocks_hours=_to_float(row.get("Focus_Time_Blocks_Hours")),
                    teams_active_hours=_to_float(row.get("Teams_Active_Hours")),
                    teams_calls_hours=_to_float(row.get("Teams_Calls_Hours")),
                    teams_chat_messages=_to_float(row.get("Teams_Chat_Messages_Sent")),
                    outlook_calendar_hours=_to_float(row.get("Outlook_Calendar_Booked_Hours")),
                    outlook_meetings_scheduled=_to_float(row.get("Outlook_Meetings_Scheduled")),
                    outlook_meeting_duration_avg_minutes=_to_float(row.get("Outlook_Meeting_Duration_Avg_Minutes")),
                    active_work_hours=_to_float(row.get("Active_Work_Hours")),
                    keyboard_mouse_activity_minutes=_to_float(row.get("Keyboard_Mouse_Activity_Minutes")),
                )
                results.setdefault(employee_id, {})[sample_date] = sample
        return results

    def _build_daily_snapshots(self) -> None:
        all_employee_ids = set(self._profiles.keys()) | set(self._biometric.keys()) | set(self._behavioral.keys())
        for employee_id in all_employee_ids:
            biometric_days = self._biometric.get(employee_id, {})
            behavioral_days = self._behavioral.get(employee_id, {})
            all_dates = sorted(set(biometric_days.keys()) | set(behavioral_days.keys()))
            snapshots: List[DailySnapshot] = []
            for day in all_dates:
                biometric = biometric_days.get(day)
                behavioral = behavioral_days.get(day)
                timestamp = datetime.combine(day, time(hour=12, minute=0))
                stress_score = self._compute_stress(biometric, behavioral)
                screen_time_minutes = 0
                if behavioral and behavioral.screen_time_hours is not None:
                    screen_time_minutes = int(round(behavioral.screen_time_hours * 60))
                collaboration_index = self._compute_collaboration_index(behavioral)
                overload_index = self._compute_overload_index(behavioral)
                snapshot = DailySnapshot(
                    timestamp=timestamp,
                    stress_score=stress_score,
                    screen_time_minutes=screen_time_minutes,
                    biometric=biometric,
                    behavioral=behavioral,
                    collaboration_index=collaboration_index,
                    overload_index=overload_index,
                )
                snapshots.append(snapshot)
            if snapshots:
                self._daily[employee_id] = snapshots

    @staticmethod
    def _compute_stress(biometric: Optional[BiometricSample], behavioral: Optional[BehavioralSample]) -> float:
        stress = 30.0
        if biometric:
            if biometric.sleep_quality_score is not None:
                stress += max(0.0, (100.0 - biometric.sleep_quality_score) * 0.3)
            if biometric.sleep_duration_hours is not None:
                stress += max(0.0, (7.0 - biometric.sleep_duration_hours) * 6.0)
            if biometric.hrv_ms is not None:
                stress += max(0.0, (60.0 - biometric.hrv_ms) * 0.6)
            if biometric.resting_heart_rate_bpm is not None:
                stress += max(0.0, (biometric.resting_heart_rate_bpm - 65.0) * 0.8)
        if behavioral:
            if behavioral.after_hours_minutes is not None:
                stress += max(0.0, behavioral.after_hours_minutes / 4.0)
            if behavioral.weekend_work_minutes is not None:
                stress += max(0.0, behavioral.weekend_work_minutes / 6.0)
            if behavioral.screen_time_hours is not None:
                stress += max(0.0, (behavioral.screen_time_hours - 9.0) * 4.0)
            if behavioral.teams_meetings_count is not None:
                stress += max(0.0, (behavioral.teams_meetings_count - 6.0) * 2.0)
        return float(min(100.0, max(0.0, stress)))

    @staticmethod
    def _compute_collaboration_index(behavioral: Optional[BehavioralSample]) -> Optional[float]:
        if behavioral is None:
            return None

        components: List[float] = []

        def add(value: Optional[float], target: float) -> None:
            if value is None or target <= 0:
                return
            normalized = max(0.0, min(value / target, 1.4))
            components.append(normalized)

        add(behavioral.teams_active_hours, 9.5)
        add(behavioral.teams_calls_hours, 4.0)
        add(behavioral.teams_meetings_count, 10.0)
        add(behavioral.teams_chat_messages, 90.0)
        add(behavioral.outlook_calendar_hours, 8.0)
        add(behavioral.outlook_meetings_scheduled, 10.0)
        add(behavioral.outlook_meeting_duration_avg_minutes, 45.0)

        if not components:
            return None

        score = sum(components) / len(components) * 100.0
        return float(round(min(100.0, max(0.0, score)), 2))

    @staticmethod
    def _compute_overload_index(behavioral: Optional[BehavioralSample]) -> Optional[float]:
        if behavioral is None:
            return None

        components: List[float] = []

        def add(value: Optional[float], target: float) -> None:
            if value is None or target <= 0:
                return
            normalized = max(0.0, min(value / target, 1.4))
            components.append(normalized)

        add(behavioral.screen_time_hours, 9.0)
        add(behavioral.active_work_hours, 9.5)
        add(
            behavioral.keyboard_mouse_activity_minutes,
            600.0,
        )

        if not components:
            return None

        score = sum(components) / len(components) * 100.0
        return float(round(min(100.0, max(0.0, score)), 2))

    def get_profile(self, employee_id: str) -> Optional[EmployeeProfileSummary]:
        return self._profiles.get(employee_id)

    def has_employee(self, employee_id: str) -> bool:
        return employee_id in self._daily

    def list_employee_ids(self) -> List[str]:
        return sorted(self._daily.keys())

    def get_daily_snapshots(self, employee_id: str) -> List[DailySnapshot]:
        return self._daily.get(employee_id, [])

    def get_latest_screen_time(self, employee_id: str) -> int:
        snapshots = self.get_daily_snapshots(employee_id)
        if not snapshots:
            return 0
        return snapshots[-1].screen_time_minutes

    def get_latest_snapshot(self, employee_id: str) -> Optional[DailySnapshot]:
        snapshots = self.get_daily_snapshots(employee_id)
        if not snapshots:
            return None
        return snapshots[-1]

    def as_biometric_trend(self, employee_id: str) -> List[BiometricTrendPoint]:
        trend: List[BiometricTrendPoint] = []
        for snapshot in self.get_daily_snapshots(employee_id):
            biometric = snapshot.biometric
            trend.append(
                BiometricTrendPoint(
                    timestamp=snapshot.timestamp,
                    sleep_quality=biometric.sleep_quality_score if biometric else None,
                    sleep_duration_hours=biometric.sleep_duration_hours if biometric else None,
                    hrv_ms=biometric.hrv_ms if biometric else None,
                    resting_heart_rate_bpm=biometric.resting_heart_rate_bpm if biometric else None,
                )
            )
        return trend

    def get_collaboration_index(self, employee_id: str, window: int = 7) -> Optional[float]:
        values: List[float] = [
            snapshot.collaboration_index
            for snapshot in self.get_daily_snapshots(employee_id)
            if snapshot.collaboration_index is not None
        ]
        if not values:
            return None
        recent = values[-window:]
        return float(round(sum(recent) / len(recent), 2))

    def get_overload_index(self, employee_id: str, window: int = 7) -> Optional[float]:
        values: List[float] = [
            snapshot.overload_index
            for snapshot in self.get_daily_snapshots(employee_id)
            if snapshot.overload_index is not None
        ]
        if not values:
            return None
        recent = values[-window:]
        return float(round(sum(recent) / len(recent), 2))

    def get_collaboration_trend(self, employee_id: str) -> List[tuple[datetime, float]]:
        trend: List[tuple[datetime, float]] = []
        for snapshot in self.get_daily_snapshots(employee_id):
            if snapshot.collaboration_index is None:
                continue
            trend.append((snapshot.timestamp, snapshot.collaboration_index))
        return trend

    def get_overload_trend(self, employee_id: str) -> List[tuple[datetime, float]]:
        trend: List[tuple[datetime, float]] = []
        for snapshot in self.get_daily_snapshots(employee_id):
            if snapshot.overload_index is None:
                continue
            trend.append((snapshot.timestamp, snapshot.overload_index))
        return trend

    def as_behavioral_trend(self, employee_id: str) -> List[BehavioralTrendPoint]:
        trend: List[BehavioralTrendPoint] = []
        for snapshot in self.get_daily_snapshots(employee_id):
            behavioral = snapshot.behavioral
            trend.append(
                BehavioralTrendPoint(
                    timestamp=snapshot.timestamp,
                    screen_time_hours=behavioral.screen_time_hours if behavioral else None,
                    after_hours_minutes=behavioral.after_hours_minutes if behavioral else None,
                    weekend_work_minutes=behavioral.weekend_work_minutes if behavioral else None,
                    meetings_count=int(behavioral.teams_meetings_count) if behavioral and behavioral.teams_meetings_count is not None else None,
                    focus_time_hours=behavioral.focus_time_blocks_hours if behavioral else None,
                    teams_active_hours=behavioral.teams_active_hours if behavioral else None,
                    teams_calls_hours=behavioral.teams_calls_hours if behavioral else None,
                    teams_chat_messages=behavioral.teams_chat_messages if behavioral else None,
                    outlook_calendar_hours=behavioral.outlook_calendar_hours if behavioral else None,
                    outlook_meetings_scheduled=behavioral.outlook_meetings_scheduled if behavioral else None,
                    outlook_meeting_duration_avg_minutes=behavioral.outlook_meeting_duration_avg_minutes if behavioral else None,
                    active_work_hours=behavioral.active_work_hours if behavioral else None,
                    keyboard_mouse_activity_minutes=behavioral.keyboard_mouse_activity_minutes if behavioral else None,
                )
            )
        return trend


def build_repository(profiles: Dict[str, EmployeeProfileSummary]) -> EmployeeDataRepository:
    return EmployeeDataRepository(profiles)
