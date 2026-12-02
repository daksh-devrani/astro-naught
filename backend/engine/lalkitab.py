class LalKitabEngine:
    """
    Lal Kitab astrology throws away Zodiac Signs entirely.
    The Ascendant is always treated as Aries (House 1), and planets are mapped purely by their House position.
    Provides highly specific 'Karmic Debts' and practical remedies based on House placements.
    """

    def __init__(self, chart_data: dict):
        self.planets = chart_data.get("planets", {})

    def get_remedies(self) -> list:
        remedies = []
        
        # Standard Lal Kitab House Mappings
        for planet, data in self.planets.items():
            house = data.get("house_vedic", 1)
            
            remedy = self._get_remedy_for_planet_in_house(planet, house)
            if remedy:
                remedies.append(remedy)
                
        return remedies

    def _get_remedy_for_planet_in_house(self, planet: str, house: int) -> dict:
        # A curated sample of Lal Kitab remedies. 
        # In a full system, this would be a massive DB.
        db = {
            "Sun": {
                6: "Sun in the 6th House: Avoid keeping a dog as a pet. Keep a fast on Sundays.",
                8: "Sun in the 8th House: Throw copper coins into a flowing river.",
                12: "Sun in the 12th House: Always eat sweet before leaving for work."
            },
            "Moon": {
                6: "Moon in the 6th House: Offer milk to a Shiva Lingam, avoid drinking milk at night.",
                8: "Moon in the 8th House: Do not construct a house in your name.",
                11: "Moon in the 11th House: Offer 11 sweet pedas to young girls."
            },
            "Mars": {
                4: "Mars in the 4th House (Manglik): Keep a square piece of silver with you.",
                8: "Mars in the 8th House: Wear a silver chain. Offer sweet bread (Tandoori Roti) to dogs."
            },
            "Mercury": {
                3: "Mercury in the 3rd House: Clean your teeth with alum (phitkari).",
                8: "Mercury in the 8th House: Bury an earthen pot filled with honey in a desolate place.",
                12: "Mercury in the 12th House: Wear a plain stainless steel ring."
            },
            "Jupiter": {
                6: "Jupiter in the 6th House: Offer clothes to a priest. Do not accept free gifts.",
                10: "Jupiter in the 10th House: Clean your nose before starting any important work."
            },
            "Venus": {
                6: "Venus in the 6th House: Ensure your spouse keeps a solid silver ball with them.",
                9: "Venus in the 9th House: Bury a silver square under a Neem tree."
            },
            "Saturn": {
                1: "Saturn in the 1st House: Do not consume alcohol or non-vegetarian food.",
                5: "Saturn in the 5th House: Keep a piece of gold or saffron tied in a yellow cloth.",
                8: "Saturn in the 8th House: Keep a square piece of silver with you. Do not go barefoot."
            },
            "Rahu": {
                1: "Rahu in the 1st House: Wear silver on your neck.",
                8: "Rahu in the 8th House: Keep fennel seeds (Saunf) under your pillow while sleeping."
            },
            "Ketu": {
                3: "Ketu in the 3rd House: Apply a saffron tilak on your forehead.",
                6: "Ketu in the 6th House: Keep a dog as a pet to ward off evils."
            }
        }
        
        if planet in db and house in db[planet]:
            return {
                "planet": planet,
                "house": house,
                "lal_kitab_remedy": db[planet][house]
            }
            
        return None
