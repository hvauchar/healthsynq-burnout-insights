from app.models.schemas import EngagementResponse, Recommendation


class RecommendationService:
    def generate_employee_recommendations(self, employee_id: str) -> EngagementResponse:
        recommendations = [
            Recommendation(
                category="Immediate",
                action="Schedule a 15-minute breathing break",
                rationale="Sustained elevated heart rate and no recorded break in 3 hours",
                suggested_impact="Expected stress reduction of 8-12%",
            ),
            Recommendation(
                category="Planning",
                action="Move retrospective prep to a deep-work slot",
                rationale="Calendar density exceeds threshold on Thursday",
                suggested_impact="Frees 45 minutes for focused delivery",
            ),
            Recommendation(
                category="Long-term",
                action="Stabilize sleep schedule with 10:30 PM reminder",
                rationale="Sleep duration variance exceeds healthy range for 4 consecutive nights",
                suggested_impact="Improves recovery trend over next week",
            ),
        ]

        nudges = [
            "Teams nudge: Share workload concerns with manager during 1:1",
            "Teams bot: Maintain wellness streak by logging a mindfulness activity today",
        ]

        return EngagementResponse(
            employee_id=employee_id,
            recommendations=recommendations,
            nudges=nudges,
            wellness_streak_days=5,
        )
