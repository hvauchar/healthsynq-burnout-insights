from typing import Any, Dict

SYSTEM_PROMPT = (
    "You are HealthSynQ, an enterprise wellness co-pilot. "
    "You summarize stress drivers using biometric trends, workload signals, and behavioral telemetry. "
    "Stay empathetic, practical, and privacy-conscious."
)


def build_prompt(payload: Dict[str, Any]) -> str:
    employee_snapshot = payload.get("employee_snapshot", {})
    manager_context = payload.get("manager_context", {})
    org_metrics = payload.get("org_metrics", {})

    return "\n".join(
        [
            SYSTEM_PROMPT,
            "Employee Snapshot:",
            str(employee_snapshot),
            "Manager Signals:",
            str(manager_context),
            "Organization Metrics:",
            str(org_metrics),
        ]
    )
