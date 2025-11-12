from datetime import datetime
from random import randint


def run() -> dict:
    # Simulates ingestion of calendar and meeting density metrics.
    payload = {
        "employee_id": f"emp-{randint(1000, 9999)}",
        "meeting_minutes": randint(120, 480),
        "focus_block_minutes": randint(45, 240),
        "after_hours_meetings": randint(0, 3),
        "ingested_at": datetime.utcnow().isoformat(),
    }
    return payload


if __name__ == "__main__":
    print(run())
