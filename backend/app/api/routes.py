from fastapi import APIRouter

from app.models.schemas import (
    EmployeeListEntry,
    EngagementResponse,
    ManagerDashboardResponse,
    OrganizationDashboardResponse,
    StressScoreResponse,
)
from app.services.recommendations import RecommendationService
from app.services.stress_service import StressAnalyticsService

router = APIRouter()

stress_service = StressAnalyticsService()
recommendation_service = RecommendationService()


@router.get("/employee/{employee_id}/stress", response_model=StressScoreResponse)
def get_employee_stress(employee_id: str) -> StressScoreResponse:
    return stress_service.compute_employee_stress(employee_id)


@router.get("/manager/{manager_id}/dashboard", response_model=ManagerDashboardResponse)
def get_manager_dashboard(manager_id: str) -> ManagerDashboardResponse:
    return stress_service.get_manager_overview(manager_id)


@router.get("/organization/dashboard", response_model=OrganizationDashboardResponse)
def get_organization_dashboard() -> OrganizationDashboardResponse:
    return stress_service.get_org_overview()


@router.get("/employee/{employee_id}/recommendations", response_model=EngagementResponse)
def get_employee_recommendations(employee_id: str) -> EngagementResponse:
    return recommendation_service.generate_employee_recommendations(employee_id)


@router.get("/employees", response_model=list[EmployeeListEntry])
def list_employees() -> list[EmployeeListEntry]:
    return stress_service.list_employees()
