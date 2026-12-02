import math
from datetime import datetime, timedelta, timezone


class BiorhythmEngine:
    """
    Calculates Biorhythm cycles (Physical, Emotional, Intellectual)
    based on the exact number of days lived since birth.
    Returns a percentage (-100% to +100%) for a given target date or multi-day timeline.
    """

    @staticmethod
    def _normalize_target_date(target_date: datetime = None) -> datetime:
        if target_date is None:
            return datetime.now(timezone.utc).replace(tzinfo=None)
        if target_date.tzinfo is not None:
            return target_date.astimezone(timezone.utc).replace(tzinfo=None)
        return target_date

    @staticmethod
    def _compute_raw_cycles(days_lived: int) -> tuple[float, float, float]:
        # Biorhythm Formulas: sin(2 * pi * t / cycle_length)
        physical = math.sin((2 * math.pi * days_lived) / 23.0) * 100.0
        emotional = math.sin((2 * math.pi * days_lived) / 28.0) * 100.0
        intellectual = math.sin((2 * math.pi * days_lived) / 33.0) * 100.0
        return physical, emotional, intellectual

    @staticmethod
    def calculate_cycles(birth_year: int, birth_month: int, birth_day: int, target_date: datetime = None) -> dict:
        normalized_target = BiorhythmEngine._normalize_target_date(target_date)
        birth_date = datetime(birth_year, birth_month, birth_day)

        t = (normalized_target - birth_date).days
        physical, emotional, intellectual = BiorhythmEngine._compute_raw_cycles(t)

        return {
            "target_date": normalized_target.strftime("%Y-%m-%d"),
            "days_lived": t,
            "physical_cycle": {
                "value": round(physical, 2),
                "status": "High" if physical > 0 else "Low",
                "meaning": "Physical energy, stamina, and overall health.",
            },
            "emotional_cycle": {
                "value": round(emotional, 2),
                "status": "High" if emotional > 0 else "Low",
                "meaning": "Mood, sensitivity, and creativity.",
            },
            "intellectual_cycle": {
                "value": round(intellectual, 2),
                "status": "High" if intellectual > 0 else "Low",
                "meaning": "Logical thinking, memory, and communication.",
            },
        }

    @staticmethod
    def calculate_timeline(
        birth_year: int,
        birth_month: int,
        birth_day: int,
        days: int = 30,
        target_date: datetime = None,
    ) -> list[dict]:
        if days <= 0:
            return []

        start_date = BiorhythmEngine._normalize_target_date(target_date)
        birth_date = datetime(birth_year, birth_month, birth_day)

        timeline = []
        for i in range(days):
            point_date = start_date + timedelta(days=i)
            t = (point_date - birth_date).days
            physical, emotional, intellectual = BiorhythmEngine._compute_raw_cycles(t)
            timeline.append({
                "day_offset": i,
                "date": point_date.strftime("%Y-%m-%d"),
                "physical": round(physical, 2),
                "emotional": round(emotional, 2),
                "intellectual": round(intellectual, 2),
            })

        return timeline
