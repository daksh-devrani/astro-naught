class JaiminiEngine:
    """
    Jaimini Astrology System.
    Calculates the 7 Chara Karakas (variables) based on the planet's exact degree within its sign.
    The planet with the highest degree becomes the Atmakaraka (Soul Planet).
    """

    KARAKA_NAMES = [
        "Atmakaraka (AK) - The Soul Planet",
        "Amatyakaraka (AmK) - The Career & Mind",
        "Bhratrikaraka (BK) - Siblings & Advisors",
        "Matrikaraka (MK) - Mother & Property",
        "Putrakaraka (PK) - Children & Creativity",
        "Gnatikaraka (GK) - Obstacles & Rivals",
        "Darakaraka (DK) - Spouse & Partnerships"
    ]

    @classmethod
    def calculate_chara_karakas(cls, planets_data: dict) -> dict:
        """
        Uses the 7-planet scheme (Sun to Saturn, excluding nodes).
        Ranks them by degree_in_sign (highest to lowest).
        """
        valid_planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
        
        # Extract the degree within the sign (0 to 30) for valid planets
        degrees = []
        for p_name in valid_planets:
            if p_name in planets_data:
                deg = planets_data[p_name].get("degree_in_sign", 0)
                degrees.append((p_name, deg))
                
        # Sort strictly descending by degree
        degrees.sort(key=lambda x: x[1], reverse=True)
        
        results = {}
        for i, (p_name, deg) in enumerate(degrees):
            if i < len(cls.KARAKA_NAMES):
                karaka_title = cls.KARAKA_NAMES[i]
                results[karaka_title] = {
                    "planet": p_name,
                    "degree": round(deg, 2)
                }
                
        return results
