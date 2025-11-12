from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.models.schemas import (
    AIInsightResponse,
    EmployeeListEntry,
    EngagementResponse,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    ManagerDashboardResponse,
    OrganizationDashboardResponse,
    StressScoreResponse,
)
from app.services.recommendations import RecommendationService
from app.services.stress_service import StressAnalyticsService
from app.services.auth_service import AuthService
from app.services.llm_insights import LLMInsightService

router = APIRouter()

stress_service = StressAnalyticsService()
recommendation_service = RecommendationService()
auth_service = AuthService()
insight_service = LLMInsightService()


def _extract_token(authorization: str | None) -> str:
    if not authorization:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Authorization header")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authorization header")
    return token


def get_current_employee_id(
    authorization: str | None = Header(default=None, alias="Authorization"),
) -> str:
    token = _extract_token(authorization)
    employee_id = auth_service.validate(token)
    if not employee_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    return employee_id


@router.post("/auth/login", response_model=LoginResponse, tags=["auth"])
def login(payload: LoginRequest) -> LoginResponse:
    auth_result = auth_service.authenticate(payload.username, payload.password)
    if not auth_result:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token, employee_id, role = auth_result
    profile = stress_service.get_profile(employee_id)
    if profile is None:
        auth_service.revoke(token)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        employee_id=employee_id,
        profile=profile,
        role=role,
    )


@router.post("/auth/logout", response_model=LogoutResponse, tags=["auth"])
def logout(authorization: str | None = Header(default=None, alias="Authorization")) -> LogoutResponse:
    token = _extract_token(authorization)
    auth_service.revoke(token)
    return LogoutResponse(status="logged_out")


@router.get("/employee/{employee_id}/stress", response_model=StressScoreResponse)
def get_employee_stress(
    employee_id: str,
    current_employee_id: str = Depends(get_current_employee_id),
) -> StressScoreResponse:
    if employee_id != current_employee_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return stress_service.compute_employee_stress(employee_id)


@router.get("/manager/{manager_id}/dashboard", response_model=ManagerDashboardResponse)
def get_manager_dashboard(manager_id: str) -> ManagerDashboardResponse:
    return stress_service.get_manager_overview(manager_id)


@router.get("/organization/dashboard", response_model=OrganizationDashboardResponse)
def get_organization_dashboard() -> OrganizationDashboardResponse:
    return stress_service.get_org_overview()


@router.get("/employee/{employee_id}/recommendations", response_model=EngagementResponse)
def get_employee_recommendations(
    employee_id: str,
    current_employee_id: str = Depends(get_current_employee_id),
) -> EngagementResponse:
    if employee_id != current_employee_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return recommendation_service.generate_employee_recommendations(employee_id)


@router.get("/employee/{employee_id}/insights", response_model=AIInsightResponse)
def get_employee_insights(
    employee_id: str,
    current_employee_id: str = Depends(get_current_employee_id),
) -> AIInsightResponse:
    if employee_id != current_employee_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return insight_service.generate_insights(employee_id)


@router.get("/me/stress", response_model=StressScoreResponse)
def get_my_stress(current_employee_id: str = Depends(get_current_employee_id)) -> StressScoreResponse:
    return stress_service.compute_employee_stress(current_employee_id)


@router.get("/me/recommendations", response_model=EngagementResponse)
def get_my_recommendations(current_employee_id: str = Depends(get_current_employee_id)) -> EngagementResponse:
    return recommendation_service.generate_employee_recommendations(current_employee_id)


@router.get("/me/insights", response_model=AIInsightResponse)
def get_my_insights(current_employee_id: str = Depends(get_current_employee_id)) -> AIInsightResponse:
    return insight_service.generate_insights(current_employee_id)


@router.get("/employees", response_model=list[EmployeeListEntry])
def list_employees(current_employee_id: str = Depends(get_current_employee_id)) -> list[EmployeeListEntry]:
    profile = stress_service.get_profile(current_employee_id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return [EmployeeListEntry(employee_id=current_employee_id, profile=profile)]
