from datetime import datetime, timedelta

class ProgressedChartEngine:
    """
    Secondary Progressions.
    Formula: 1 Day = 1 Year of Life.
    Returns the exact target datetime that represents the user's current psychological evolution.
    """

    @staticmethod
    def calculate_progressed_date(birth_year: int, birth_month: int, birth_day: int, target_date: datetime = None) -> dict:
        if target_date is None:
            target_date = datetime.utcnow()
            
        birth_date = datetime(birth_year, birth_month, birth_day)
        
        # Calculate exact age in years (with decimal precision)
        days_lived = (target_date - birth_date).days
        age_in_years = days_lived / 365.25
        
        # 1 day = 1 year. So add `age_in_years` days to the birth date
        progressed_date = birth_date + timedelta(days=age_in_years)
        
        return {
            "current_age": round(age_in_years, 2),
            "progressed_date_utc": progressed_date.strftime("%Y-%m-%d %H:%M:%S UTC"),
            "insight": f"Your psychological state right now matches the cosmic weather that occurred exactly {round(age_in_years, 2)} days after you were born."
        }
