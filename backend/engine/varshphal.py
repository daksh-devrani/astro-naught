class VarshphalEngine:
    """
    Varshphal (Solar Return Chart).
    Calculates the themes and focus for a specific year of life based on when the Sun 
    returns to its natal degree. For API simplicity, this acts on the natal chart structure
    and overlays yearly themes.
    """

    @classmethod
    def generate_yearly_report(cls, natal_chart: dict, target_year: int, birth_year: int) -> dict:
        age = target_year - birth_year
        
        # Muntha is a critical concept in Varshphal. 
        # It moves one sign per year, starting from the natal ascendant.
        ascendant_sign = natal_chart.get("ascendant", {}).get("sign", "Aries")
        signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
        
        try:
            asc_index = signs.index(ascendant_sign)
        except ValueError:
            asc_index = 0
            
        # Move Muntha by exactly 'age' signs
        muntha_index = (asc_index + age) % 12
        muntha_sign = signs[muntha_index]
        
        # Determine Muntha House (relative to Ascendant)
        # 1-indexed house
        muntha_house = ((muntha_index - asc_index) % 12) + 1
        
        return {
            "target_year": target_year,
            "age_in_target_year": age,
            "muntha_sign": muntha_sign,
            "muntha_house": muntha_house,
            "yearly_theme": cls._get_muntha_reading(muntha_house)
        }

    @staticmethod
    def _get_muntha_reading(house: int) -> str:
        db = {
            1: "A year of immense self-focus, physical vitality, and starting completely fresh.",
            2: "Financial matters, family wealth, and your diet will be the absolute focus of this year.",
            3: "A highly active year filled with short travels, communication, and heavy reliance on siblings/friends.",
            4: "Focus shifts inward to your home, mother, real estate, and emotional peace.",
            5: "A year of creativity, romance, children, and potentially taking speculative financial risks.",
            6: "A challenging year demanding hard work, dealing with enemies or debts, and focusing heavily on health.",
            7: "Partnerships, marriage, and public image will completely dominate this year.",
            8: "A transformative, intense year. Sudden changes, deep psychological shifts, or dealing with other people's money.",
            9: "Long-distance travel, higher education, spirituality, and a search for meaning will define this year.",
            10: "A massive year for career, public status, and authority. Your professional life is the absolute priority.",
            11: "A highly rewarding year for networking, fulfilling desires, and gaining financial windfalls.",
            12: "A year of isolation, spiritual retreat, foreign travels, or dealing with hidden enemies. Rest is required."
        }
        return db.get(house, "A year of generalized growth and learning.")
