import ephem
from datetime import datetime, timedelta


class MuhuratEngine:
    """
    Calculates Daily Auspicious and Inauspicious timings based on Sunrise/Sunset.
    Includes Rahu Kaal, Gulika Kaal, Yamaganda Kaal, Abhijit Muhurat, and Choghadiya.
    """

    RAHU_PORTIONS = {0: 2, 1: 7, 2: 5, 3: 6, 4: 4, 5: 3, 6: 8}
    GULIKA_PORTIONS = {0: 6, 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 7}
    YAMAGANDA_PORTIONS = {0: 4, 1: 3, 2: 2, 3: 1, 4: 7, 5: 6, 6: 5}

    CHOGHADIYA_META = {
        "Udveg": {"quality": "Avoid", "ruler": "Sun"},
        "Char": {"quality": "Neutral", "ruler": "Venus"},
        "Labh": {"quality": "Good", "ruler": "Mercury"},
        "Amrit": {"quality": "Good", "ruler": "Moon"},
        "Kaal": {"quality": "Avoid", "ruler": "Saturn"},
        "Shubh": {"quality": "Good", "ruler": "Jupiter"},
        "Rog": {"quality": "Avoid", "ruler": "Mars"},
    }

    DAY_CHOGHADIYA_CYCLE = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"]
    NIGHT_CHOGHADIYA_CYCLE = ["Shubh", "Amrit", "Char", "Rog", "Kaal", "Labh", "Udveg"]

    DAY_CHOGHADIYA_START = {
        0: "Amrit",  # Monday
        1: "Rog",    # Tuesday
        2: "Labh",   # Wednesday
        3: "Shubh",  # Thursday
        4: "Char",   # Friday
        5: "Kaal",   # Saturday
        6: "Udveg",  # Sunday
    }

    NIGHT_CHOGHADIYA_START = {
        0: "Char",   # Monday
        1: "Kaal",   # Tuesday
        2: "Udveg",  # Wednesday
        3: "Amrit",  # Thursday
        4: "Rog",    # Friday
        5: "Labh",   # Saturday
        6: "Shubh",  # Sunday
    }

    @staticmethod
    def _fallback_sun_times(year: int, month: int, day: int, lon: float) -> tuple[datetime, datetime]:
        lon_offset = timedelta(hours=lon / 15.0)
        sunrise = datetime(year, month, day, 6, 0, 0) - lon_offset
        sunset = datetime(year, month, day, 18, 0, 0) - lon_offset
        return sunrise, sunset

    @staticmethod
    def get_sunrise_sunset(year: int, month: int, day: int, lat: float, lon: float):
        # Anchor to approximate local solar noon so eastern/western longitudes
        # always resolve the same local day's sunrise and sunset.
        lon_offset = timedelta(hours=lon / 15.0)
        solar_noon = datetime(year, month, day, 12, 0, 0) - lon_offset

        observer = ephem.Observer()
        observer.lat = str(lat)
        observer.lon = str(lon)
        observer.date = solar_noon.strftime("%Y/%m/%d %H:%M:%S")

        sun = ephem.Sun()
        try:
            sunrise = observer.previous_rising(sun).datetime()
            sunset = observer.next_setting(sun).datetime()
        except (ephem.AlwaysUpError, ephem.NeverUpError):
            return MuhuratEngine._fallback_sun_times(year, month, day, lon)

        day_seconds = (sunset - sunrise).total_seconds()
        if day_seconds <= 0 or day_seconds >= 86400:
            return MuhuratEngine._fallback_sun_times(year, month, day, lon)

        return sunrise, sunset

    @classmethod
    def get_sun_times(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        sunrise, sunset = cls.get_sunrise_sunset(year, month, day, lat, lon)
        return {
            "sunrise_utc": sunrise.strftime("%H:%M UTC"),
            "sunset_utc": sunset.strftime("%H:%M UTC"),
        }

    @classmethod
    def _calculate_eighth_kaal(
        cls,
        year: int,
        month: int,
        day: int,
        lat: float,
        lon: float,
        name: str,
        portions: dict[int, int],
        description: str,
    ) -> dict:
        sunrise, sunset = cls.get_sunrise_sunset(year, month, day, lat, lon)
        day_duration = (sunset - sunrise).total_seconds()
        portion = day_duration / 8.0

        weekday = datetime(year, month, day).weekday()
        target_portion = portions[weekday]

        start_time = sunrise + timedelta(seconds=(target_portion - 1) * portion)
        end_time = start_time + timedelta(seconds=portion)

        return {
            "name": name,
            "is_auspicious": False,
            "start_time": start_time.strftime("%H:%M UTC"),
            "end_time": end_time.strftime("%H:%M UTC"),
            "description": description,
        }

    @classmethod
    def calculate_rahu_kaal(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        """
        Rahu Kaal is a 1/8th daytime inauspicious window that depends on the day of the week.
        It shifts proportionally based on actual sunrise-sunset duration.
        """
        return cls._calculate_eighth_kaal(
            year, month, day, lat, lon,
            name="Rahu Kaal",
            portions=cls.RAHU_PORTIONS,
            description="A highly inauspicious period for starting new ventures or signing contracts.",
        )

    @classmethod
    def calculate_gulika_kaal(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        """
        Gulika Kaal (ruled by Saturn's son Mandi/Gulika) repeats actions begun during this window.
        """
        return cls._calculate_eighth_kaal(
            year, month, day, lat, lon,
            name="Gulika Kaal",
            portions=cls.GULIKA_PORTIONS,
            description="Inauspicious period ruled by Gulika; avoid initiating major tasks, loans, or travel.",
        )

    @classmethod
    def calculate_yamaganda_kaal(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        """
        Yamaganda Kaal is an inauspicious 1/8th daytime period associated with Yama.
        """
        return cls._calculate_eighth_kaal(
            year, month, day, lat, lon,
            name="Yamaganda Kaal",
            portions=cls.YAMAGANDA_PORTIONS,
            description="Inauspicious window ruled by Yama; unfavorable for new beginnings or important ceremonies.",
        )

    @classmethod
    def calculate_abhijit_muhurat(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        """
        Abhijit Muhurat is the most auspicious time of the day, centering around solar noon.
        It is the 8th Muhurat out of 15 daytime Muhurats.
        """
        sunrise, sunset = cls.get_sunrise_sunset(year, month, day, lat, lon)
        day_duration = (sunset - sunrise).total_seconds()
        muhurat_duration = day_duration / 15.0

        start_time = sunrise + timedelta(seconds=7 * muhurat_duration)
        end_time = start_time + timedelta(seconds=muhurat_duration)

        return {
            "name": "Abhijit Muhurat",
            "is_auspicious": True,
            "start_time": start_time.strftime("%H:%M UTC"),
            "end_time": end_time.strftime("%H:%M UTC"),
            "description": "Extremely auspicious window. Ideal for major life events, investments, and ceremonies.",
        }

    @classmethod
    def _build_choghadiya_slots(
        cls,
        start_dt: datetime,
        end_dt: datetime,
        cycle: list[str],
        start_name: str,
    ) -> list[dict]:
        total_seconds = (end_dt - start_dt).total_seconds()
        slot_seconds = total_seconds / 8.0
        start_idx = cycle.index(start_name)

        slots = []
        for idx in range(8):
            name = cycle[(start_idx + idx) % len(cycle)]
            meta = cls.CHOGHADIYA_META[name]
            slot_start = start_dt + timedelta(seconds=idx * slot_seconds)
            slot_end = slot_start + timedelta(seconds=slot_seconds)
            slots.append({
                "slot": idx + 1,
                "name": name,
                "quality": meta["quality"],
                "ruler": meta["ruler"],
                "start_time": slot_start.strftime("%H:%M UTC"),
                "end_time": slot_end.strftime("%H:%M UTC"),
            })
        return slots

    @classmethod
    def calculate_choghadiya(cls, year: int, month: int, day: int, lat: float, lon: float) -> dict:
        """
        Computes 8 daytime slots (sunrise to sunset) and 8 nighttime slots (sunset to next sunrise)
        using authentic Vedic Choghadiya cyclical sequences.
        """
        sunrise, sunset = cls.get_sunrise_sunset(year, month, day, lat, lon)
        next_day = datetime(year, month, day) + timedelta(days=1)
        next_sunrise, _ = cls.get_sunrise_sunset(next_day.year, next_day.month, next_day.day, lat, lon)
        if next_sunrise <= sunset:
            next_sunrise = sunset + timedelta(hours=12)

        weekday = datetime(year, month, day).weekday()
        day_slots = cls._build_choghadiya_slots(
            sunrise, sunset, cls.DAY_CHOGHADIYA_CYCLE, cls.DAY_CHOGHADIYA_START[weekday]
        )
        night_slots = cls._build_choghadiya_slots(
            sunset, next_sunrise, cls.NIGHT_CHOGHADIYA_CYCLE, cls.NIGHT_CHOGHADIYA_START[weekday]
        )

        return {
            "day": day_slots,
            "night": night_slots,
        }
