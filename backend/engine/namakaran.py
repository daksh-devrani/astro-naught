class NamakaranEngine:
    """
    Namakaran (Baby Naming) Engine.
    Provides the auspicious starting syllables for a name based on the Moon's Nakshatra and Pada (1-4).
    """

    # Complete mapping of 27 Nakshatras * 4 Padas = 108 sounds
    NAKSHATRA_SYLLABLES = {
        "Ashwini": ["Chu", "Che", "Cho", "La"],
        "Bharani": ["Li", "Lu", "Le", "Lo"],
        "Krittika": ["A", "I", "U", "E"],
        "Rohini": ["O", "Va", "Vi", "Vu"],
        "Mrigashira": ["Ve", "Vo", "Ka", "Ki"],
        "Ardra": ["Ku", "Gha", "Ng", "Chha"],
        "Punarvasu": ["Ke", "Ko", "Ha", "Hi"],
        "Pushya": ["Hu", "He", "Ho", "Da"],
        "Ashlesha": ["Di", "Du", "De", "Do"],
        "Magha": ["Ma", "Mi", "Mu", "Me"],
        "Purva Phalguni": ["Mo", "Ta", "Ti", "Tu"],
        "Uttara Phalguni": ["Te", "To", "Pa", "Pi"],
        "Hasta": ["Pu", "Sha", "Na", "Tha"],
        "Chitra": ["Pe", "Po", "Ra", "Ri"],
        "Swati": ["Ru", "Re", "Ro", "Ta"],
        "Vishakha": ["Ti", "Tu", "Te", "To"],
        "Anuradha": ["Na", "Ni", "Nu", "Ne"],
        "Jyeshtha": ["No", "Ya", "Yi", "Yu"],
        "Mula": ["Ye", "Yo", "Bha", "Bhi"],
        "Purva Ashadha": ["Bhu", "Dha", "Bha", "Dha"],
        "Uttara Ashadha": ["Bhe", "Bho", "Ja", "Ji"],
        "Shravana": ["Ju", "Je", "Jo", "Gha"],
        "Dhanishta": ["Ga", "Gi", "Gu", "Ge"],
        "Shatabhisha": ["Go", "Sa", "Si", "Su"],
        "Purva Bhadrapada": ["Se", "So", "Da", "Di"],
        "Uttara Bhadrapada": ["Du", "Tha", "Jha", "Da"],
        "Revati": ["De", "Do", "Cha", "Chi"]
    }

    @classmethod
    def get_naming_letters(cls, nakshatra_name: str, pada: int) -> dict:
        """
        Returns the specific auspicious syllable for the exact Pada, 
        and the full list of options for the general Nakshatra.
        """
        if nakshatra_name not in cls.NAKSHATRA_SYLLABLES:
            return None
            
        sounds = cls.NAKSHATRA_SYLLABLES[nakshatra_name]
        
        # Pada is 1-indexed (1, 2, 3, 4)
        pada_index = min(max(pada - 1, 0), 3)
        exact_syllable = sounds[pada_index]
        
        return {
            "nakshatra": nakshatra_name,
            "pada": pada,
            "exact_syllable": exact_syllable,
            "all_nakshatra_syllables": sounds,
            "recommendation": f"Based on birth in {nakshatra_name} Pada {pada}, the most auspicious starting sound for the baby's name is '{exact_syllable}'."
        }
