from app.models.schemas import (
    EmployeeDemographics,
    EmployeeProfileSummary,
    EngagementResponse,
    Recommendation,
)

from app.services.stress_service import EMPLOYEE_PROFILES


class RecommendationService:
    def generate_employee_recommendations(self, employee_id: str) -> EngagementResponse:
        profile_entry = EMPLOYEE_PROFILES.get(employee_id)
        profile: EmployeeProfileSummary

        if profile_entry:
            profile = profile_entry["profile"]
        else:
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

        if employee_id == "alex-chen":
            recommendations = [
                Recommendation(
                    category="Immediate",
                    action="Institute a daily 90-minute focus block",
                    rationale="Code churn and after-hours commits indicate context switching",
                    suggested_impact="Reduces rework and perceived overload",
                ),
                Recommendation(
                    category="Planning",
                    action="Auto-schedule a hard stop at 7:00 PM",
                    rationale="Calendar analysis shows 4 consecutive late nights",
                    suggested_impact="Improves sleep opportunity by 90 minutes",
                ),
                Recommendation(
                    category="Support",
                    action="Book resilience coaching session",
                    rationale="Mental health survey trend declining for 3 weeks",
                    suggested_impact="Rebuilds coping strategies over next sprint",
                ),
            ]
            nudges = [
                "Teams nudge: Wrap tasks by 18:30 and log shutdown",
                "Mobile: Guided breathing session to lower HRV strain",
            ]
            wellness_streak = 2
        elif employee_id == "jordan-smith":
            recommendations = [
                Recommendation(
                    category="Optimization",
                    action="Protect Friday afternoon for reflection",
                    rationale="Maintaining balance correlates with weekly reset ritual",
                    suggested_impact="Sustains wellness index in green band",
                ),
                Recommendation(
                    category="Habit",
                    action="Continue lunchtime walk streak",
                    rationale="Steps and HRV stability linked to midday resets",
                    suggested_impact="Keeps stress below 50th percentile",
                ),
                Recommendation(
                    category="Growth",
                    action="Mentor teammate on boundary setting",
                    rationale="Positive role modeling amplifies team health",
                    suggested_impact="Improves team resilience share by 12%",
                ),
            ]
            nudges = [
                "Teams bot: Celebrate 21-day wellness streak",
                "Email digest: Share balanced workload tips with squad",
            ]
            wellness_streak = 14
        elif employee_id == "priya-patel":
            recommendations = [
                Recommendation(
                    category="Cycle Support",
                    action="Adjust sprint workload during high-symptom days",
                    rationale="Cycle analytics predicts low energy window next Tuesday",
                    suggested_impact="Prevents spike above 70 stress score",
                ),
                Recommendation(
                    category="Routine",
                    action="Enable adaptive mindfulness reminders",
                    rationale="Micro-break compliance dips during luteal phase",
                    suggested_impact="Keeps HRV within baseline range",
                ),
                Recommendation(
                    category="Collaboration",
                    action="Sync with manager on flexible stand-up coverage",
                    rationale="Daily coordination load correlates with fatigue markers",
                    suggested_impact="Reduces perceived pressure by 18%",
                ),
            ]
            nudges = [
                "Teams nudge: Log energy level to personalize interventions",
                "Mobile: 10-minute evening stretch for recovery",
            ]
            wellness_streak = 6
        else:
            recommendations = [
                Recommendation(
                    category="Baseline",
                    action="Complete onboarding survey",
                    rationale="Need inputs to tailor stress interventions",
                    suggested_impact="Unlocks personalized nudges",
                )
            ]
            nudges = ["Teams bot: Share your working style to refine insights"]
            wellness_streak = 0

        return EngagementResponse(
            employee_id=employee_id,
            profile=profile,
            recommendations=recommendations,
            nudges=nudges,
            wellness_streak_days=wellness_streak,
        )
