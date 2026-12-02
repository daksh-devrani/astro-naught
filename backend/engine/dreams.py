class DreamInterpretationEngine:
    """
    Analyzes current dreams by overlaying the current Transit Moon
    onto the user's Natal 12th House (The House of Dreams and Subconscious).
    """

    SIGNS = [
        "Aries", "Taurus", "Gemini", "Cancer",
        "Leo", "Virgo", "Libra", "Scorpio",
        "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]
    SIGN_TO_NUM = {sign: idx + 1 for idx, sign in enumerate(SIGNS)}
    LORD_MAP = {
        "Aries": "Mars", "Taurus": "Venus", "Gemini": "Mercury", "Cancer": "Moon",
        "Leo": "Sun", "Virgo": "Mercury", "Libra": "Venus", "Scorpio": "Mars",
        "Sagittarius": "Jupiter", "Capricorn": "Saturn", "Aquarius": "Saturn", "Pisces": "Jupiter",
    }

    @classmethod
    def _resolve_twelfth_sign(cls, natal_chart: dict) -> str:
        kp_cusps = natal_chart.get("kp_cusps") or {}
        cusp_12 = kp_cusps.get(12) or kp_cusps.get("12") or {}
        if isinstance(cusp_12, dict) and cusp_12.get("sign"):
            return cusp_12["sign"]

        ascendant = natal_chart.get("ascendant") or {}
        asc_sign_num = ascendant.get("sign_number")
        if not isinstance(asc_sign_num, (int, float)) and ascendant.get("sign") in cls.SIGN_TO_NUM:
            asc_sign_num = cls.SIGN_TO_NUM[ascendant["sign"]]

        if isinstance(asc_sign_num, (int, float)) and 1 <= int(asc_sign_num) <= 12:
            twelfth_num = ((int(asc_sign_num) - 1 + 11) % 12) + 1
            return cls.SIGNS[twelfth_num - 1]

        return "Pisces"

    @classmethod
    def interpret_dreams(cls, natal_chart: dict, transit_moon_sign: str) -> dict:
        natal_chart = natal_chart or {}
        houses = natal_chart.get("houses") or {}
        twelfth_house = houses.get(12) if 12 in houses else houses.get("12", [])
        if twelfth_house is None:
            twelfth_house = []

        twelfth_lord_sign = cls._resolve_twelfth_sign(natal_chart)
        twelfth_lord = cls.LORD_MAP.get(twelfth_lord_sign, "Jupiter")

        insights = f"Your subconscious (12th House in {twelfth_lord_sign}) is ruled by {twelfth_lord}. "
        if twelfth_house:
            occupants_str = ", ".join(str(p) for p in twelfth_house)
            insights += f"With {occupants_str} residing in your 12th house, your dreamscape is especially vivid and karmically active. "

        if transit_moon_sign == twelfth_lord_sign:
            insights += (
                f"Because the Moon is currently transiting this exact sign ({transit_moon_sign}), "
                "your dreams right now are highly prophetic, vivid, and deeply connected to your core spiritual needs."
            )
        else:
            insights += (
                f"With the Moon currently transiting {transit_moon_sign}, your dreams may take on the flavor of "
                f"this sign—look for themes of {cls._get_sign_theme(transit_moon_sign)} merging with your deep subconscious."
            )

        return {
            "current_moon_transit": transit_moon_sign,
            "subconscious_lord": twelfth_lord,
            "twelfth_house_sign": twelfth_lord_sign,
            "twelfth_house_occupants": list(twelfth_house),
            "dream_interpretation": insights,
        }

    @classmethod
    def _get_sign_theme(cls, sign: str) -> str:
        themes = {
            "Aries": "action, conflict, and rushing",
            "Taurus": "security, nature, and stubbornness",
            "Gemini": "conversations, travel, and fragmented thoughts",
            "Cancer": "family, water, and deep emotions",
            "Leo": "performance, pride, and being seen",
            "Virgo": "organization, anxiety, and work",
            "Libra": "partnerships, balance, and aesthetics",
            "Scorpio": "secrets, intensity, and transformation",
            "Sagittarius": "travel, running, and philosophical quests",
            "Capricorn": "mountains, authority, and structures",
            "Aquarius": "flying, aliens, and community",
            "Pisces": "oceans, pure surrealism, and spirituality",
        }
        return themes.get(sign, "fluidity")
