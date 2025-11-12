from statistics import mean
from typing import Iterable


def compute_stress_score(heart_rate: int, meeting_minutes: int, sleep_minutes: int) -> float:
    normalized = [heart_rate / 1.2, meeting_minutes / 5, (480 - sleep_minutes) / 4]
    return round(mean(normalized), 2)
