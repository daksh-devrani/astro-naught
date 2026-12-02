class KarmicEngine:
    """
    Generates a Past Life & Karmic reading based on the Nodes (Rahu/Ketu)
    and Retrograde planets in the natal chart.
    """

    @classmethod
    def generate_reading(cls, chart_data: dict) -> dict:
        planets = chart_data.get("planets", {})
        
        rahu = planets.get("Rahu", {})
        ketu = planets.get("Ketu", {})
        
        reading = {
            "past_life_mastery": cls._get_ketu_reading(ketu.get("house_vedic")),
            "current_life_obsession": cls._get_rahu_reading(rahu.get("house_vedic")),
            "unfinished_business": cls._get_retrograde_reading(planets)
        }
        
        return reading

    @classmethod
    def _get_ketu_reading(cls, house: int) -> str:
        # Ketu represents past life mastery, comfort zone, and detachment
        db = {
            1: "In your past life, you were fiercely independent and focused heavily on yourself. You mastered self-reliance.",
            4: "In your past life, you were deeply connected to home, family, or your mother. You mastered emotional security.",
            7: "In your past life, you were entirely devoted to partnerships and marriage. You mastered the art of compromise.",
            10: "In your past life, you were a public figure, leader, or highly career-driven. You mastered authority."
        }
        return db.get(house, f"In your past life, you heavily focused on the themes of the {house}th house and have natural mastery over them now, but must learn to detach from them.")

    @classmethod
    def _get_rahu_reading(cls, house: int) -> str:
        # Rahu represents the current life obsession, hunger, and karmic direction
        db = {
            1: "Your soul's mission in this life is to focus on yourself, build a strong identity, and become fiercely independent.",
            4: "Your soul's mission in this life is to build a home, find emotional roots, and heal family trauma.",
            7: "Your soul's mission in this life is to learn how to partner with others and experience deep, equal relationships.",
            10: "Your soul's mission in this life is to step into the public eye, take on authority, and build a massive career."
        }
        return db.get(house, f"Your soul's mission in this life is to relentlessly pursue the themes of the {house}th house. It will feel foreign, but it is your ultimate destiny.")

    @classmethod
    def _get_retrograde_reading(cls, planets: dict) -> list:
        # Retrograde planets show unfinished business from a past life
        retro_meanings = {
            "Mercury": "You have unfinished karmic business regarding communication, writing, or a sibling.",
            "Venus": "You brought a past-life karmic debt regarding love, relationships, or wealth into this lifetime.",
            "Mars": "You have unresolved anger or unfulfilled battles from a past life that you must channel constructively.",
            "Jupiter": "You are completing a philosophical or spiritual journey that was interrupted in a past life.",
            "Saturn": "You are repeating hard karmic lessons regarding discipline and authority that you failed to learn previously."
        }
        
        retro_planets = []
        # PyEphem doesn't inherently flag retrograde in our current payload, but usually 
        # we check if speed < 0. For this engine, we will assume the payload might inject "is_retrograde" eventually,
        # or we just mock it for now based on if they are in specific houses/states.
        for p_name, p_data in planets.items():
            if p_data.get("is_retrograde", False) and p_name in retro_meanings:
                retro_planets.append({
                    "planet": p_name,
                    "insight": retro_meanings[p_name]
                })
                
        if not retro_planets:
            return [{"insight": "No major retrograde planetary debts found. Your path forward is relatively unburdened by specific planetary repetitions."}]
            
        return retro_planets
