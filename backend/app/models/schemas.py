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
    teams_active_hours: float | None = None
    teams_calls_hours: float | None = None
    teams_chat_messages: float | None = None
    outlook_calendar_hours: float | None = None
    outlook_meetings_scheduled: float | None = None
    outlook_meeting_duration_avg_minutes: float | None = None
    active_work_hours: float | None = None
    keyboard_mouse_activity_minutes: float | None = None


class MetricTrendPoint(BaseModel):
    timestamp: datetime
    value: float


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
    collaboration_load_index: Optional[float] = None
    digital_overload_index: Optional[float] = None
    collaboration_trend: List[MetricTrendPoint] = []
    digital_overload_trend: List[MetricTrendPoint] = []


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


class ManagerAIInsights(BaseModel):
    generated_at: datetime
    summary: str
    alerts: List[str]
    recommendations: List[str]


class ManagerAggregateSummary(BaseModel):
    headcount: int
    high_risk_count: int
    average_stress_score: float
    average_collaboration_index: float | None = None
    average_digital_overload_index: float | None = None
    average_after_hours_minutes: float | None = None
    average_weekend_work_minutes: float | None = None
    average_focus_time_hours: float | None = None
    average_meetings_count: float | None = None


class ManagerTrendSeries(BaseModel):
    metric: str
    label: str
    unit: str
    points: List[MetricTrendPoint]


class ManagerTeamBreakdown(BaseModel):
    employee_id: str
    display_name: str
    stress_score: float
    stress_priority: str
    collaboration_index: float | None = None
    digital_overload_index: float | None = None
    after_hours_minutes: float | None = None
    weekend_work_minutes: float | None = None
    focus_time_hours: float | None = None
    meetings_count: float | None = None


class ManagerDashboardResponse(BaseModel):
    manager_id: str
    team_heatmap: List[ManagerTeamStress]
    burnout_alerts: List[str]
    aggregate_summary: ManagerAggregateSummary
    trend_series: List[ManagerTrendSeries]
    team_breakdown: List[ManagerTeamBreakdown]
    ai_insights: ManagerAIInsights


class OrganizationDrilldown(BaseModel):
    department: str
    wellness_index: float
    predicted_risk: float


class OrganizationDashboardResponse(BaseModel):
    overall_wellness_index: float
    predictive_risk_summary: str
    departments: List[OrganizationDrilldown]
