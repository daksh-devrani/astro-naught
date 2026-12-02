class SynastryEngine:
    """
    Modern Social Synastry Engine.
    Unlike traditional marriage matching (Ashtakoot), this analyzes the elemental makeup
    between two charts to provide 'Co-Star' style Friendship and Trust scores.
    """

    @classmethod
    def calculate_friendship_compatibility(cls, chart_a: dict, chart_b: dict) -> dict:
        planets_a = chart_a.get("planets", {})
        planets_b = chart_b.get("planets", {})
        
        sun_a = cls._get_element(planets_a.get("Sun", {}).get("sign"))
        sun_b = cls._get_element(planets_b.get("Sun", {}).get("sign"))
        
        moon_a = cls._get_element(planets_a.get("Moon", {}).get("sign"))
        moon_b = cls._get_element(planets_b.get("Moon", {}).get("sign"))
        
        merc_a = cls._get_element(planets_a.get("Mercury", {}).get("sign"))
        merc_b = cls._get_element(planets_b.get("Mercury", {}).get("sign"))
        
        communication = cls._score_elements(merc_a, merc_b)
        emotional_trust = cls._score_elements(moon_a, moon_b)
        core_values = cls._score_elements(sun_a, sun_b)
        
        overall = round((communication + emotional_trust + core_values) / 3)
        
        return {
            "communication_score": communication,
            "emotional_trust_score": emotional_trust,
            "core_values_score": core_values,
            "overall_friendship_score": overall,
            "insight": f"Your communication is {'seamless' if communication >= 80 else 'a learning curve'}, and emotionally you are {'deeply aligned' if emotional_trust >= 80 else 'teaching each other new perspectives'}."
        }

    @staticmethod
    def _get_element(sign: str) -> str:
        if sign in ["Aries", "Leo", "Sagittarius"]: return "Fire"
        if sign in ["Taurus", "Virgo", "Capricorn"]: return "Earth"
        if sign in ["Gemini", "Libra", "Aquarius"]: return "Air"
        if sign in ["Cancer", "Scorpio", "Pisces"]: return "Water"
        return "Unknown"
        
    @staticmethod
    def _score_elements(e1: str, e2: str) -> int:
        if e1 == "Unknown" or e2 == "Unknown": return 50
        if e1 == e2: return 100
        # Fire & Air are highly compatible, Earth & Water are highly compatible
        if (e1 in ["Fire", "Air"] and e2 in ["Fire", "Air"]) or (e1 in ["Earth", "Water"] and e2 in ["Earth", "Water"]): 
            return 85
        return 45
