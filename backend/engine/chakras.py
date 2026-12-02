class ChakraEngine:
    """
    Maps weak or afflicted planets to the 7 Chakras of the body.
    Provides holistic remedies such as Yoga poses and meditations to clear energetic blockages.
    """

    # Planet to Chakra Mapping
    CHAKRA_MAP = {
        "Sun": {"name": "Manipura (Solar Plexus)", "focus": "Confidence, Willpower", "yoga": "Boat Pose (Navasana)", "mantra": "RAM"},
        "Moon": {"name": "Svadhisthana (Sacral)", "focus": "Emotions, Creativity", "yoga": "Goddess Pose (Utkata Konasana)", "mantra": "VAM"},
        "Mars": {"name": "Muladhara (Root)", "focus": "Survival, Grounding", "yoga": "Warrior I (Virabhadrasana I)", "mantra": "LAM"},
        "Mercury": {"name": "Vishuddha (Throat)", "focus": "Communication, Truth", "yoga": "Fish Pose (Matsyasana)", "mantra": "HAM"},
        "Jupiter": {"name": "Ajna (Third Eye)", "focus": "Intuition, Wisdom", "yoga": "Child's Pose (Balasana)", "mantra": "OM"},
        "Venus": {"name": "Anahata (Heart)", "focus": "Love, Compassion", "yoga": "Camel Pose (Ustrasana)", "mantra": "YAM"},
        "Saturn": {"name": "Muladhara (Root) & Sahasrara (Crown)", "focus": "Discipline & Spiritual Connection", "yoga": "Tree Pose (Vrksasana)", "mantra": "AUM"}
    }

    @classmethod
    def get_chakra_alignment(cls, planets_data: dict) -> dict:
        """
        Identifies which Chakras might be blocked based on debilitated or combust planets.
        """
        blockages = []
        strengths = []
        
        for p_name, p_data in planets_data.items():
            if p_name not in cls.CHAKRA_MAP:
                continue
                
            chakra_info = cls.CHAKRA_MAP[p_name]
            
            # Identify Blockages
            if p_data.get("is_debilitated") or p_data.get("is_combust") or p_data.get("house_vedic") in [6, 8, 12]:
                blockages.append({
                    "planet": p_name,
                    "reason": "Debilitated or in a Dusthana house (6, 8, 12)",
                    "blocked_chakra": chakra_info["name"],
                    "focus_area": chakra_info["focus"],
                    "remedy_yoga": chakra_info["yoga"],
                    "seed_mantra": chakra_info["mantra"]
                })
            
            # Identify Strengths
            elif p_data.get("is_exalted") or p_data.get("is_vargottama") or p_data.get("house_vedic") in [1, 5, 9]:
                strengths.append({
                    "planet": p_name,
                    "strong_chakra": chakra_info["name"]
                })
                
        return {
            "blocked_chakras": blockages,
            "strong_chakras": strengths
        }
