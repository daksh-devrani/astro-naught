class CartographyEngine:
    """
    Astro-Cartography (Locational Astrology).
    Analyzes the 9th House (Long Distance Travel) and 12th House (Foreign Settlement)
    and computes planetary power lines mapped to terrestrial longitudes for SVG world plotting.
    """

    SIGNS = [
        "Aries", "Taurus", "Gemini", "Cancer",
        "Leo", "Virgo", "Libra", "Scorpio",
        "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]
    SIGN_TO_NUM = {sign: idx + 1 for idx, sign in enumerate(SIGNS)}

    LINE_PLANETS = ["Sun", "Moon", "Jupiter", "Venus", "Saturn", "Mars", "Mercury", "Rahu"]

    PLANET_META = {
        "Sun": {
            "power": "Dynamic",
            "theme": "Vitality, leadership, visibility, and career recognition.",
        },
        "Moon": {
            "power": "Benefic",
            "theme": "Emotional belonging, home, nourishment, and intuition.",
        },
        "Jupiter": {
            "power": "Benefic",
            "theme": "Expansion, wisdom, prosperity, and fortunate opportunities.",
        },
        "Venus": {
            "power": "Benefic",
            "theme": "Love, creativity, harmony, beauty, and financial comfort.",
        },
        "Saturn": {
            "power": "Karmic",
            "theme": "Discipline, long-term structure, endurance, and karmic mastery.",
        },
        "Mars": {
            "power": "Dynamic",
            "theme": "Drive, courage, entrepreneurship, and bold breakthroughs.",
        },
        "Mercury": {
            "power": "Benefic",
            "theme": "Commerce, intellect, networking, writing, and learning.",
        },
        "Rahu": {
            "power": "Karmic",
            "theme": "Ambition, foreign breakthroughs, reinvention, and unconventional rise.",
        },
    }

    LONGITUDE_REGIONS = [
        (-135.0, "Pacific Islands, Honolulu, Anchorage, French Polynesia"),
        (-105.0, "Vancouver, Seattle, San Francisco, Los Angeles"),
        (-80.0, "Denver, Austin, Mexico City, Chicago"),
        (-55.0, "New York, Toronto, Miami, Lima, Bogota"),
        (-25.0, "Sao Paulo, Rio de Janeiro, Buenos Aires, Reykjavik"),
        (5.0, "London, Lisbon, Madrid, Dublin, Casablanca"),
        (30.0, "Paris, Zurich, Berlin, Rome, Cape Town"),
        (55.0, "Athens, Cairo, Istanbul, Nairobi, Dubai"),
        (85.0, "Mumbai, New Delhi, Bengaluru, Tashkent, Colombo"),
        (115.0, "Bangkok, Singapore, Jakarta, Kathmandu, Chengdu"),
        (145.0, "Tokyo, Seoul, Shanghai, Taipei, Manila"),
        (180.1, "Sydney, Melbourne, Auckland, Fiji"),
    ]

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

    @classmethod
    def _resolve_planet_degree_and_sign(cls, p_data: dict) -> tuple[float, int]:
        abs_deg = p_data.get("absolute_degree")
        if abs_deg is None:
            abs_deg = p_data.get("degree")
        if abs_deg is not None:
            deg = float(abs_deg) % 360.0
        else:
            sign_name = p_data.get("sign", "Aries")
            sign_idx = cls.SIGN_TO_NUM.get(sign_name, 1) - 1
            deg_in_sign = float(p_data.get("degree_in_sign", 0.0) or 0.0)
            deg = ((sign_idx * 30.0) + deg_in_sign) % 360.0

        sign_num = p_data.get("sign_number")
        if isinstance(sign_num, (int, float)) and 1 <= int(sign_num) <= 12:
            sign_num = int(sign_num)
        elif p_data.get("sign") in cls.SIGN_TO_NUM:
            sign_num = cls.SIGN_TO_NUM[p_data["sign"]]
        else:
            sign_num = int(deg // 30.0) + 1

        return deg, sign_num

    @classmethod
    def _regions_for_longitude(cls, geo_lon: float) -> str:
        for upper_bound, cities in cls.LONGITUDE_REGIONS:
            if geo_lon < upper_bound:
                return cities
        return cls.LONGITUDE_REGIONS[-1][1]

    @classmethod
    def _build_planetary_lines(cls, chart_data: dict) -> list[dict]:
        asc_data = chart_data.get("ascendant") or {}
        asc_deg = float(asc_data.get("degree", 0.0) or 0.0)
        planets = chart_data.get("planets") or {}

        lines = []
        for p_name in cls.LINE_PLANETS:
            p_data = planets.get(p_name)
            if not isinstance(p_data, dict):
                continue

            p_deg, sign_num = cls._resolve_planet_degree_and_sign(p_data)
            geo_lon = ((p_deg - asc_deg + 180.0) % 360.0) - 180.0
            x_percent = round(((geo_lon + 180.0) / 360.0) * 100.0, 2)
            line_type = "MC" if (sign_num % 2 == 1) else "AC"
            meta = cls.PLANET_META[p_name]

            lines.append({
                "planet": p_name,
                "geo_lon": round(geo_lon, 2),
                "x_percent": x_percent,
                "line_type": line_type,
                "power": meta["power"],
                "theme": meta["theme"],
                "favorable_regions": cls._regions_for_longitude(geo_lon),
            })

        return lines

    @classmethod
    def get_locational_insights(cls, chart_data: dict) -> dict:
        chart_data = chart_data or {}

        ninth_sign = cls._resolve_house_sign(chart_data, 9, "Sagittarius")
        twelfth_sign = cls._resolve_house_sign(chart_data, 12, "Pisces")

        return {
            "travel_profile": cls._get_elemental_location(ninth_sign),
            "settlement_profile": cls._get_elemental_location(twelfth_sign),
            "travel_sign": ninth_sign,
            "settlement_sign": twelfth_sign,
            "planetary_lines": cls._build_planetary_lines(chart_data),
        }

    @staticmethod
    def _get_elemental_location(sign: str) -> dict:
        fire_signs = ["Aries", "Leo", "Sagittarius"]
        earth_signs = ["Taurus", "Virgo", "Capricorn"]
        air_signs = ["Gemini", "Libra", "Aquarius"]

        if sign in fire_signs:
            return {
                "element": "Fire",
                "ideal_geography": "Hot, dry climates, deserts, or bustling metropolitan cities with vibrant nightlife.",
                "vibe": "High energy, adventure, and constant movement.",
                "example_cities": "Dubai, Las Vegas, Madrid, Phoenix",
            }
        elif sign in earth_signs:
            return {
                "element": "Earth",
                "ideal_geography": "Mountain ranges, lush valleys, forests, or highly structured historical cities.",
                "vibe": "Grounded, slow-paced, nature-oriented, and secure.",
                "example_cities": "Zurich, Denver, Kyoto, Edinburgh",
            }
        elif sign in air_signs:
            return {
                "element": "Air",
                "ideal_geography": "High-altitude locations, windy cities, or major tech and cultural hubs.",
                "vibe": "Socially buzzing, intellectually stimulating, and highly communicative.",
                "example_cities": "London, San Francisco, Chicago, Tokyo",
            }
        else:  # Water
            return {
                "element": "Water",
                "ideal_geography": "Coastal cities, islands, lakesides, or anywhere near a massive body of water.",
                "vibe": "Healing, emotionally fluid, peaceful, and spiritually deep.",
                "example_cities": "Bali, Venice, Miami, Sydney",
            }
