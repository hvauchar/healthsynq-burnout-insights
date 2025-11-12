from app.models.schemas import EmployeeDemographics, EmployeeProfileSummary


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


PROFILE_REGISTRY: dict[str, EmployeeProfileSummary] = {
    "alex-chen": _make_profile(
        name="Alex Chen",
        age=32,
        gender="Male",
        height_cm=175,
        height_imperial="5 ft 9 in",
        weight_kg=82,
        weight_imperial="181 lbs",
        persona="Stressed & Overworked",
        overview="Senior developer clocking 10+ hour days with slipping recovery and declining mental health markers.",
    ),
    "jordan-smith": _make_profile(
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
    "priya-patel": _make_profile(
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
}
