from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class StressTrendPoint(BaseModel):
    timestamp: datetime
    score: float


class BiometricTrendPoint(BaseModel):
    timestamp: datetime
    sleep_quality: float | None = None
    sleep_duration_hours: float | None = None
    hrv_ms: float | None = None
    resting_heart_rate_bpm: float | None = None


class BehavioralTrendPoint(BaseModel):
    timestamp: datetime
    screen_time_hours: float | None = None
    after_hours_minutes: float | None = None
    weekend_work_minutes: float | None = None
    meetings_count: int | None = None
    focus_time_hours: float | None = None


class EmployeeDemographics(BaseModel):
    name: str
    age: int
    gender: str
    height_cm: int
    height_imperial: str
    weight_kg: int
    weight_imperial: str


class EmployeeProfileSummary(BaseModel):
    persona: str
    overview: str
    demographics: EmployeeDemographics


class EmployeeListEntry(BaseModel):
    employee_id: str
    profile: EmployeeProfileSummary


class StressScoreResponse(BaseModel):
    employee_id: str
    stress_score: float
    priority: str
    trend: List[StressTrendPoint]
    screen_time_minutes: int
    profile: EmployeeProfileSummary
    biometric_trend: List[BiometricTrendPoint] = []
    behavioral_trend: List[BehavioralTrendPoint] = []


class InsightAlert(BaseModel):
    category: str
    headline: str
    detail: str


class AIInsightResponse(BaseModel):
    employee_id: str
    generated_at: datetime
    overall_wellbeing: str
    alerts: List[InsightAlert]
    recommendations: List[str]
    persona: Optional[str] = None
    name: Optional[str] = None


class Recommendation(BaseModel):
    category: str
    action: str
    rationale: str
    suggested_impact: str


class EngagementResponse(BaseModel):
    employee_id: str
    profile: EmployeeProfileSummary
    recommendations: List[Recommendation]
    nudges: List[str]
    wellness_streak_days: int


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    employee_id: str
    profile: EmployeeProfileSummary
    role: Optional[str] = "employee"


class LogoutResponse(BaseModel):
    status: str


class ManagerTeamStress(BaseModel):
    team_member_id: str
    anonymized_hash: str
    stress_score: float
    risk_level: str


class ManagerDashboardResponse(BaseModel):
    manager_id: str
    team_heatmap: List[ManagerTeamStress]
    burnout_alerts: List[str]


class OrganizationDrilldown(BaseModel):
    department: str
    wellness_index: float
    predicted_risk: float


class OrganizationDashboardResponse(BaseModel):
    overall_wellness_index: float
    predictive_risk_summary: str
    departments: List[OrganizationDrilldown]
