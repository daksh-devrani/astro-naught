class FinancialEngine:
    """
    Financial Astrology Engine.
    Analyzes the 2nd House (Accumulated Wealth) and 11th House (Liquid Gains / Network)
    including house lords and planetary occupants to provide a personalized wealth profile.
    """

    SIGNS = [
        "Aries", "Taurus", "Gemini", "Cancer",
        "Leo", "Virgo", "Libra", "Scorpio",
        "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]
    SIGN_TO_NUM = {sign: idx + 1 for idx, sign in enumerate(SIGNS)}

    @classmethod
    def _resolve_house_sign(cls, chart_data: dict, house_num: int, default_sign: str) -> str:
        kp_cusps = chart_data.get("kp_cusps") or {}
        cusp = kp_cusps.get(house_num) or kp_cusps.get(str(house_num)) or {}
        if isinstance(cusp, dict) and cusp.get("sign"):
            return cusp["sign"]

        ascendant = chart_data.get("ascendant") or {}
        asc_sign_num = ascendant.get("sign_number")
        if not isinstance(asc_sign_num, (int, float)) and ascendant.get("sign") in cls.SIGN_TO_NUM:
            asc_sign_num = cls.SIGN_TO_NUM[ascendant["sign"]]

        if isinstance(asc_sign_num, (int, float)) and 1 <= int(asc_sign_num) <= 12:
            target_num = ((int(asc_sign_num) - 1 + house_num - 1) % 12) + 1
            return cls.SIGNS[target_num - 1]

        return default_sign

    @staticmethod
    def _resolve_house_occupants(chart_data: dict, house_num: int) -> list[str]:
        houses = chart_data.get("houses") or {}
        if house_num in houses:
            return list(houses[house_num] or [])
        str_key = str(house_num)
        if str_key in houses:
            return list(houses[str_key] or [])

        planets = chart_data.get("planets") or {}
        occupants = []
        for p_name, p_data in planets.items():
            if not isinstance(p_data, dict):
                continue
            p_house = p_data.get("house_vedic")
            if p_house is None:
                p_house = p_data.get("house")
            if p_house == house_num:
                occupants.append(p_name)
        return occupants

    @staticmethod
    def _build_strategy_note(
        chart_data: dict,
        second_lord: str,
        eleventh_lord: str,
        wealth_occupants: list[str],
        gains_occupants: list[str],
    ) -> str:
        planets = chart_data.get("planets") or {}
        parts = []

        w_lord_data = planets.get(second_lord) or {}
        g_lord_data = planets.get(eleventh_lord) or {}

        w_house = w_lord_data.get("house_vedic") or w_lord_data.get("house")
        g_house = g_lord_data.get("house_vedic") or g_lord_data.get("house")

        if w_house in (1, 2, 5, 9, 10, 11):
            parts.append(
                f"Your wealth ruler {second_lord} sits constructively in House {w_house}, "
                "supporting steady asset compounding and long-term capital retention."
            )
        elif w_house in (6, 8, 12):
            parts.append(
                f"With your wealth ruler {second_lord} in House {w_house}, automate savings and maintain "
                "disciplined reserves to buffer unexpected expenses."
            )
        else:
            parts.append(
                f"Channel {second_lord}'s discipline into consistent saving habits and clearly defined asset allocation."
            )

        if g_house in (1, 2, 5, 9, 10, 11):
            parts.append(
                f"Your gains ruler {eleventh_lord} in House {g_house} favors scalable income through partnerships, skill leverage, and networks."
            )

        if wealth_occupants:
            parts.append(
                f"2nd-house occupants ({', '.join(wealth_occupants)}) actively shape cash-flow instincts and spending patterns."
            )
        if gains_occupants:
            parts.append(
                f"11th-house occupants ({', '.join(gains_occupants)}) amplify income opportunities via collaborative ventures."
            )

        if not wealth_occupants and not gains_occupants:
            parts.append(
                f"Focus on activating {second_lord} for reserves and {eleventh_lord} for recurring cash-flow growth."
            )

        return " ".join(parts)

    @classmethod
    def get_wealth_profile(cls, chart_data: dict) -> dict:
        chart_data = chart_data or {}

        second_sign = cls._resolve_house_sign(chart_data, 2, "Taurus")
        eleventh_sign = cls._resolve_house_sign(chart_data, 11, "Aquarius")

        second_lord = cls._get_lord(second_sign)
        eleventh_lord = cls._get_lord(eleventh_sign)

        wealth_occupants = cls._resolve_house_occupants(chart_data, 2)
        gains_occupants = cls._resolve_house_occupants(chart_data, 11)
        strategy_note = cls._build_strategy_note(
            chart_data, second_lord, eleventh_lord, wealth_occupants, gains_occupants
        )

        return {
            "wealth_house_sign": second_sign,
            "wealth_lord": second_lord,
            "wealth_house_occupants": wealth_occupants,
            "accumulation_style": cls._get_wealth_style(second_sign),
            "gains_house_sign": eleventh_sign,
            "gains_lord": eleventh_lord,
            "gains_house_occupants": gains_occupants,
            "income_style": cls._get_income_style(eleventh_sign),
            "strategy_note": strategy_note,
        }

    @staticmethod
    def _get_lord(sign: str) -> str:
        lords = {
            "Aries": "Mars", "Scorpio": "Mars",
            "Taurus": "Venus", "Libra": "Venus",
            "Gemini": "Mercury", "Virgo": "Mercury",
            "Cancer": "Moon",
            "Leo": "Sun",
            "Sagittarius": "Jupiter", "Pisces": "Jupiter",
            "Capricorn": "Saturn", "Aquarius": "Saturn",
        }
        return lords.get(sign, "Jupiter")

    @staticmethod
    def _get_wealth_style(sign: str) -> str:
        styles = {
            "Aries": "Wealth comes through pioneering efforts, startups, and high-risk investments. You spend as fast as you earn.",
            "Taurus": "Extremely stable wealth accumulation. You prefer tangible assets like real estate, gold, and blue-chip stocks.",
            "Gemini": "Multiple streams of income. You monetize your communication skills, writing, or trading.",
            "Cancer": "Wealth is tied to emotional security. You prefer safe, nurturing investments, often in hospitality or real estate.",
            "Leo": "You spend on luxury and status. Wealth comes through leadership, entertainment, or highly creative pursuits.",
            "Virgo": "Meticulous budgeter. Wealth accumulates slowly but surely through service, healthcare, or analytical work.",
            "Libra": "Wealth comes through partnerships, law, or aesthetics. You spend heavily on art, fashion, and social events.",
            "Scorpio": "Secretive wealth. Excellent at managing other people's money, inheritances, or deep research investments.",
            "Sagittarius": "Lucky and expansive with money. Wealth comes from foreign investments, publishing, or higher education.",
            "Capricorn": "The ultimate long-term planner. Wealth is built through sheer discipline, corporate climbing, and delayed gratification.",
            "Aquarius": "Unconventional wealth. You earn through technology, crypto, large networks, or humanitarian causes.",
            "Pisces": "Fluid approach to money. Wealth often manifests through art, spirituality, or healing, but budgets can be chaotic.",
        }
        return styles.get(sign, "Balanced wealth accumulation.")

    @staticmethod
    def _get_income_style(sign: str) -> str:
        styles = {
            "Aries": "Gains come from individual competitive efforts and taking the lead in large organizations.",
            "Taurus": "Steady, reliable gains from loyal networks and long-term financial institutions.",
            "Gemini": "Gains through networking, sales, and constantly shifting social circles.",
            "Cancer": "Your network is like family. Gains come from close-knit communities and female networks.",
            "Leo": "Gains from high-status individuals, government connections, and being in the spotlight.",
            "Virgo": "Gains through highly specialized skills, unions, and providing indispensable services.",
            "Libra": "Gains through business partnerships, diplomacy, and a vast, harmonious social network.",
            "Scorpio": "Gains from hidden sources, exclusive networks, or profound psychological transformations.",
            "Sagittarius": "Massive gains from international networks, spiritual groups, or academic institutions.",
            "Capricorn": "Gains through older, established individuals, corporate networks, and slow-building alliances.",
            "Aquarius": "Your ideal zone for gains. Massive success through tech, large social movements, and wide friend groups.",
            "Pisces": "Gains through charitable networks, the arts, and trusting your intuition in group settings.",
        }
        return styles.get(sign, "Balanced income generation.")
