class AsteroidEngine:
    """
    Asteroids & Fixed Stars Engine.
    Detects conjunctions (within 2.5 degrees) between natal planets and major Fixed Stars.
    Provides a 'Shadow Reading' mapping psychological archetypes (Lilith/Chiron energy).
    """

    SIGNS = [
        "Aries", "Taurus", "Gemini", "Cancer",
        "Leo", "Virgo", "Libra", "Scorpio",
        "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]

    FIXED_STARS = [
        {
            "name": "Algol",
            "longitude": 32.0,
            "significance": "Intense passion, potential for sudden upheaval, but immense creative power if channeled.",
            "myth": "The Medusa's Head",
        },
        {
            "name": "Aldebaran",
            "longitude": 45.0,
            "significance": "Honor, intelligence, eloquence, and massive success through integrity.",
            "myth": "The Eye of the Bull",
        },
        {
            "name": "Sirius",
            "longitude": 80.0,
            "significance": "Fame, wealth, and a sacred mission. One of the most fortunate stars in the sky.",
            "myth": "The Dog Star (Spiritual Sun)",
        },
        {
            "name": "Regulus",
            "longitude": 125.0,
            "significance": "Royal honors, leadership, and success, provided revenge is avoided.",
            "myth": "The Heart of the Lion",
        },
        {
            "name": "Spica",
            "longitude": 179.0,
            "significance": "Brilliance, artistic talents, and unexpected windfalls. Highly auspicious.",
            "myth": "The Wheat Ear of Virgo",
        },
        {
            "name": "Antares",
            "longitude": 225.0,
            "significance": "Strategic brilliance, military honors, and intensity, but prone to obsession.",
            "myth": "The Heart of the Scorpion",
        },
    ]

    @classmethod
    def _resolve_absolute_longitude(cls, p_data: dict) -> float:
        abs_deg = p_data.get("absolute_degree")
        if abs_deg is not None:
            return float(abs_deg) % 360.0

        sign_num = p_data.get("sign_number")
        if isinstance(sign_num, (int, float)) and 1 <= int(sign_num) <= 12:
            sign_idx = int(sign_num) - 1
        else:
            sign_name = p_data.get("sign", "Aries")
            try:
                sign_idx = cls.SIGNS.index(sign_name)
            except ValueError:
                sign_idx = 0

        degree = p_data.get("degree_in_sign")
        if degree is None:
            degree = p_data.get("norm_degree", 0.0)

        return ((sign_idx * 30.0) + float(degree or 0.0)) % 360.0

    @classmethod
    def analyze_fixed_stars(cls, chart_data: dict) -> dict:
        chart_data = chart_data or {}
        planets = chart_data.get("planets") or {}
        conjunctions = []

        for p_name, p_data in planets.items():
            if p_name in ("Uranus", "Neptune", "Pluto") or not isinstance(p_data, dict):
                continue

            absolute_longitude = cls._resolve_absolute_longitude(p_data)

            for star in cls.FIXED_STARS:
                diff = abs(absolute_longitude - star["longitude"])
                orb = min(diff, 360.0 - diff)
                if orb <= 2.5:
                    conjunctions.append({
                        "star": star["name"],
                        "planet": p_name,
                        "myth": star["myth"],
                        "significance": star["significance"],
                        "orb": round(orb, 2),
                    })

        conjunctions.sort(key=lambda item: item["orb"])
        ascendant = (chart_data.get("ascendant") or {}).get("sign", "Aries")

        return {
            "fixed_star_conjunctions": conjunctions,
            "shadow_reading": cls._get_shadow_reading(ascendant),
        }

    @staticmethod
    def _get_shadow_reading(ascendant: str) -> dict:
        # A psychological reading mapping the typical Chiron/Lilith wounding based on the Ascendant
        readings = {
            "Aries": {"wound": "Fear of being powerless.", "healing": "Embracing vulnerability as true strength."},
            "Taurus": {"wound": "Fear of financial or emotional scarcity.", "healing": "Realizing your inherent self-worth cannot be bought."},
            "Gemini": {"wound": "Fear of being misunderstood or intellectually inferior.", "healing": "Trusting your unique voice and intuition."},
            "Cancer": {"wound": "Fear of abandonment and lack of emotional safety.", "healing": "Becoming your own mother and finding inner security."},
            "Leo": {"wound": "Fear of being invisible or unappreciated.", "healing": "Shining for yourself rather than for the applause of others."},
            "Virgo": {"wound": "Fear of imperfection and chaos.", "healing": "Accepting that flaws are what make life beautiful."},
            "Libra": {"wound": "Fear of conflict and being disliked.", "healing": "Setting radical boundaries and embracing necessary friction."},
            "Scorpio": {"wound": "Fear of betrayal and losing control.", "healing": "Surrendering to the unknown and trusting the process of rebirth."},
            "Sagittarius": {"wound": "Fear of being trapped or losing meaning.", "healing": "Finding freedom within commitment and daily rituals."},
            "Capricorn": {"wound": "Fear of failure and not being enough.", "healing": "Realizing you are worthy of love even when you aren't producing."},
            "Aquarius": {"wound": "Fear of being ordinary or losing individuality.", "healing": "Connecting deeply with humanity without needing to be an outsider."},
            "Pisces": {"wound": "Fear of reality and harsh boundaries.", "healing": "Grounding your immense empathy into practical, everyday actions."},
        }
        return readings.get(ascendant, readings["Aries"])
