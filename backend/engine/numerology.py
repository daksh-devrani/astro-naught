class NumerologyEngine:
    """
    Computes standard numerology parameters:
    - Radical Number (Moolank / Life Path from Day)
    - Destiny Number (Bhagyank / Life Path from Full DOB)
    - Name Number (Chaldean method)
    """

    CHALDEAN_MAP = {
        'a': 1, 'b': 2, 'c': 3, 'd': 4, 'e': 5, 'f': 8, 'g': 3, 'h': 5,
        'i': 1, 'j': 1, 'k': 2, 'l': 3, 'm': 4, 'n': 5, 'o': 7, 'p': 8,
        'q': 1, 'r': 2, 's': 3, 't': 4, 'u': 6, 'v': 6, 'w': 6, 'x': 5,
        'y': 1, 'z': 7
    }

    @staticmethod
    def _reduce_to_single_digit(n: int) -> int:
        while n > 9:
            n = sum(int(digit) for digit in str(n))
        return n

    @classmethod
    def calculate_radical_number(cls, day: int) -> int:
        """Moolank: The sum of the birth day."""
        return cls._reduce_to_single_digit(day)

    @classmethod
    def calculate_destiny_number(cls, day: int, month: int, year: int) -> int:
        """Bhagyank: The sum of the full date of birth."""
        total = sum(int(d) for d in f"{day:02d}") + sum(int(m) for m in f"{month:02d}") + sum(int(y) for y in str(year))
        return cls._reduce_to_single_digit(total)

    @classmethod
    def calculate_name_number(cls, name: str) -> int:
        """Calculates the destiny of the name using Chaldean numerology."""
        name = name.lower()
        total = 0
        for char in name:
            if char in cls.CHALDEAN_MAP:
                total += cls.CHALDEAN_MAP[char]
        if total == 0:
            return 0
        return cls._reduce_to_single_digit(total)

    @classmethod
    def generate_report(cls, name: str, day: int, month: int, year: int) -> dict:
        radical = cls.calculate_radical_number(day)
        destiny = cls.calculate_destiny_number(day, month, year)
        name_num = cls.calculate_name_number(name)

        interpretations = {
            1: "Sun: Leadership, independence, and original thinking.",
            2: "Moon: Intuition, diplomacy, and sensitivity.",
            3: "Jupiter: Creativity, communication, and optimism.",
            4: "Rahu: Practicality, discipline, and unconventional approaches.",
            5: "Mercury: Freedom, adaptability, and sharp intellect.",
            6: "Venus: Love, responsibility, and artistic harmony.",
            7: "Ketu: Spirituality, analysis, and deep introspection.",
            8: "Saturn: Ambition, karma, and material success.",
            9: "Mars: Humanitarianism, courage, and fiery energy."
        }

        return {
            "radical_number": radical,
            "radical_interpretation": interpretations.get(radical, ""),
            "destiny_number": destiny,
            "destiny_interpretation": interpretations.get(destiny, ""),
            "name_number": name_num,
            "name_interpretation": interpretations.get(name_num, "")
        }
