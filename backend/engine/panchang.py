import math

class PanchangEngine:
    """
    Computes the 5 limbs of time (Panchang) for a given moment, 
    based on the exact longitudinal degrees of the Sun and Moon.
    """
    
    @staticmethod
    def calculate_tithi(sun_deg: float, moon_deg: float) -> dict:
        """
        Calculates Lunar Day (Tithi).
        There are 30 Tithis in a lunar month. Each is 12 degrees of difference.
        """
        diff = (moon_deg - sun_deg) % 360.0
        tithi_num = int(diff // 12.0) + 1
        
        # 1-15 is Shukla Paksha (Waxing), 16-30 is Krishna Paksha (Waning)
        paksha = "Shukla (Waxing)" if tithi_num <= 15 else "Krishna (Waning)"
        tithi_name_num = tithi_num if tithi_num <= 15 else tithi_num - 15
        
        tithi_names = [
            "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", 
            "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", 
            "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", 
            "Purnima" if tithi_num <= 15 else "Amavasya"
        ]
        
        return {
            "tithi_number": tithi_num,
            "name": tithi_names[tithi_name_num - 1],
            "paksha": paksha,
            "percent_complete": ((diff % 12.0) / 12.0) * 100
        }

    @staticmethod
    def calculate_yoga(sun_deg: float, moon_deg: float) -> dict:
        """
        Calculates Nitya Yoga.
        Based on the sum of Sun and Moon longitudes, divided by 13 deg 20 min.
        """
        sum_deg = (sun_deg + moon_deg) % 360.0
        yoga_num = int(sum_deg / (360.0 / 27.0)) + 1
        
        yogas = [
            "Vishkumbha", "Priti", "Ayushman", "Saubhagya", "Shobhana", 
            "Atiganda", "Sukarma", "Dhriti", "Shoola", "Ganda", 
            "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", 
            "Siddhi", "Vyatipata", "Variyan", "Parigha", "Shiva", 
            "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", 
            "Indra", "Vaidhriti"
        ]
        
        return {
            "yoga_number": yoga_num,
            "name": yogas[yoga_num - 1]
        }

    @staticmethod
    def calculate_karana(sun_deg: float, moon_deg: float) -> dict:
        """
        Calculates Karana (Half of a Tithi).
        Each Karana is 6 degrees of difference.
        """
        diff = (moon_deg - sun_deg) % 360.0
        karana_num = int(diff // 6.0) + 1
        
        karanas = [
            "Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti", 
            "Shakuni", "Chatushpada", "Naga", "Kintughna"
        ]
        
        # Karana cycling logic is specific (first is Kintughna, then cycles 1-7, last 3 are fixed)
        if karana_num == 1:
            name = "Kintughna"
        elif karana_num >= 58:
            name = karanas[karana_num - 58 + 7] # 58=Shakuni, 59=Chatushpada, 60=Naga
        else:
            name = karanas[(karana_num - 2) % 7]
            
        return {
            "karana_number": karana_num,
            "name": name
        }

    @classmethod
    def generate_panchang(cls, sun_deg: float, moon_deg: float) -> dict:
        return {
            "tithi": cls.calculate_tithi(sun_deg, moon_deg),
            "yoga": cls.calculate_yoga(sun_deg, moon_deg),
            "karana": cls.calculate_karana(sun_deg, moon_deg)
        }
