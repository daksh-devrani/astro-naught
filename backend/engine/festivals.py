from datetime import datetime, timedelta

class FestivalEngine:
    """
    Calculates important Hindu Fasting (Vrat) days based on the current Tithi.
    Supports Ekadashi, Pradosh, Purnima, and Amavasya.
    """

    @staticmethod
    def get_todays_festival(tithi_number: int) -> dict:
        """
        Tithi is a number from 1 to 30.
        1-15 = Shukla Paksha (Waxing)
        16-30 = Krishna Paksha (Waning)
        """
        if tithi_number in [11, 26]:
            return {
                "festival": "Ekadashi",
                "type": "Fasting (Vrat)",
                "significance": "Dedicated to Lord Vishnu. highly auspicious for spiritual cleansing.",
                "rules": "Strict fasting. Avoid grains, rice, and beans."
            }
        elif tithi_number in [13, 28]:
            return {
                "festival": "Pradosh Vrat",
                "type": "Fasting (Vrat)",
                "significance": "Dedicated to Lord Shiva and Goddess Parvati.",
                "rules": "Fast during the day. Break the fast after evening prayers (Pradosh Kaal) at sunset."
            }
        elif tithi_number == 15:
            return {
                "festival": "Purnima (Full Moon)",
                "type": "Spiritual Day",
                "significance": "The Moon is at its maximum strength. Auspicious for Satyanarayan Puja.",
                "rules": "Many observe a fast or eat only one meal. Excellent day for meditation."
            }
        elif tithi_number == 30:
            return {
                "festival": "Amavasya (New Moon)",
                "type": "Ancestral Day",
                "significance": "A day for honoring ancestors (Pitru Tarpan).",
                "rules": "Not considered auspicious for new beginnings. Good for charity and quiet reflection."
            }
            
        return None
