from datetime import datetime
from random import randint


def run() -> dict:
    # Simulates ingestion of wearable metrics into the landing zone.
    payload = {
        "employee_id": f"emp-{randint(1000, 9999)}",
        "heart_rate": randint(55, 110),
        "hrv": randint(20, 110),
        "sleep_minutes": randint(300, 460),
        "ingested_at": datetime.utcnow().isoformat(),
    }
    return payload


if __name__ == "__main__":
    print(run())
