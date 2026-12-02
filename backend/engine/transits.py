from datetime import datetime
from backend.engine.sade_sati import SadeSatiTracker
from backend.rules.constants import SIGN_NAMES


class TransitEngine:
    """
    Calculates where the planets are currently (Transit Chart) 
    and overlays them onto a Natal Chart to generate daily/weekly deterministic insights.
    """

    PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
    
    def __init__(self, natal_chart: dict, current_positions: dict):
        self.natal_chart = natal_chart
        self.current_positions = current_positions

    @staticmethod
    def _extract_degree(planet_entry) -> float | None:
        if isinstance(planet_entry, (int, float)):
            return float(planet_entry) % 360.0
        if isinstance(planet_entry, dict):
            deg = planet_entry.get("absolute_degree", planet_entry.get("degree"))
            if deg is not None:
                return float(deg) % 360.0
        return None
        
    def _get_house_for_degree(self, degree: float) -> int:
        """Determines which house a given degree falls into based on the natal KP cusps."""
        norm_deg = float(degree) % 360.0
        cusps = self.natal_chart.get("kp_cusps", {})
        if not cusps:
            # Fallback to whole sign houses if KP cusps are missing
            asc_sign = self.natal_chart.get("ascendant", {}).get("sign_number", 1)
            transit_sign = int(norm_deg // 30.0) + 1
            return (transit_sign - asc_sign) % 12 + 1

        # KP Cusp Logic (handle both int and str keys, and both "degree" and "absolute_degree")
        matched_any_cusp = False
        for h in range(1, 13):
            next_h = (h % 12) + 1
            curr_obj = cusps.get(h) if h in cusps else cusps.get(str(h))
            next_obj = cusps.get(next_h) if next_h in cusps else cusps.get(str(next_h))
            if not isinstance(curr_obj, dict) or not isinstance(next_obj, dict):
                continue

            matched_any_cusp = True
            curr_cusp = float(curr_obj.get("degree", curr_obj.get("absolute_degree", 0))) % 360.0
            next_cusp = float(next_obj.get("degree", next_obj.get("absolute_degree", 0))) % 360.0
            
            # Normal case (e.g., Cusp 1 at 10 deg, Cusp 2 at 40 deg)
            if curr_cusp < next_cusp:
                if curr_cusp <= norm_deg < next_cusp:
                    return h
            elif curr_cusp > next_cusp:
                # Wrap around 360 case (e.g., Cusp 12 at 350 deg, Cusp 1 at 20 deg)
                if norm_deg >= curr_cusp or norm_deg < next_cusp:
                    return h

        if not matched_any_cusp:
            asc_sign = self.natal_chart.get("ascendant", {}).get("sign_number", 1)
            transit_sign = int(norm_deg // 30.0) + 1
            return (transit_sign - asc_sign) % 12 + 1
                    
        return 1 # Fallback

    def generate_daily_insights(self) -> list:
        """
        Generates deterministic insights based on the current transit positions
        interacting with the user's natal chart.
        """
        insights = []
        
        # 1. Transit Moon (Daily Mood/Focus)
        moon_transit_deg = self._extract_degree(self.current_positions.get("Moon"))
        if moon_transit_deg is not None:
            moon_house = self._get_house_for_degree(moon_transit_deg)
            insights.append(self._get_moon_transit_insight(moon_house))
            
        # 2. Transit Sun (Monthly Theme)
        sun_transit_deg = self._extract_degree(self.current_positions.get("Sun"))
        if sun_transit_deg is not None:
            sun_house = self._get_house_for_degree(sun_transit_deg)
            insights.append(self._get_sun_transit_insight(sun_house))
            
        # 3. Transit Jupiter (Yearly Growth)
        jup_transit_deg = self._extract_degree(self.current_positions.get("Jupiter"))
        if jup_transit_deg is not None:
            jup_house = self._get_house_for_degree(jup_transit_deg)
            insights.append(self._get_jupiter_transit_insight(jup_house))
            
        # 4. Transit Saturn (Current Sade Sati & Challenges)
        saturn_transit_deg = self._extract_degree(self.current_positions.get("Saturn"))
        if saturn_transit_deg is not None:
            saturn_house = self._get_house_for_degree(saturn_transit_deg)
            insights.append(self._get_saturn_transit_insight(saturn_house, saturn_transit_deg))
            
        return insights

    def generate_all_planet_transits(self) -> list:
        """
        Returns structured transit details for all 9 Vedic planets, including
        their natal house overlay, retrograde status, and major aspects (conjunction,
        opposition, trine within 6 degrees) to natal planets.
        """
        natal_planets = self.natal_chart.get("planets", {})
        results = []

        for planet in self.PLANET_ORDER:
            p_entry = self.current_positions.get(planet)
            abs_deg = self._extract_degree(p_entry)
            if abs_deg is None:
                continue

            sign_number = int(abs_deg // 30.0) + 1
            degree_in_sign = abs_deg % 30.0
            sign_name = SIGN_NAMES.get(sign_number, f"Sign {sign_number}")
            is_retrograde = planet in ("Rahu", "Ketu")

            if isinstance(p_entry, dict):
                sign_name = p_entry.get("sign", sign_name)
                sign_number = p_entry.get("sign_number", sign_number)
                degree_in_sign = p_entry.get("degree_in_sign", degree_in_sign)
                is_retrograde = bool(p_entry.get("is_retrograde", is_retrograde))

            natal_house = self._get_house_for_degree(abs_deg)
            natal_aspects = []

            for natal_name, natal_entry in natal_planets.items():
                natal_deg = self._extract_degree(natal_entry)
                if natal_deg is None:
                    continue
                diff = abs(abs_deg - natal_deg)
                dist = min(diff, 360.0 - diff)

                if dist <= 6.0:
                    natal_aspects.append(f"Conjunction Natal {natal_name} ({round(dist, 1)}°)")
                elif abs(dist - 180.0) <= 6.0:
                    natal_aspects.append(f"Opposition Natal {natal_name} ({round(abs(dist - 180.0), 1)}°)")
                elif abs(dist - 120.0) <= 6.0:
                    natal_aspects.append(f"Trine Natal {natal_name} ({round(abs(dist - 120.0), 1)}°)")

            results.append({
                "planet": planet,
                "sign": sign_name,
                "sign_number": sign_number,
                "degree_in_sign": round(degree_in_sign, 2),
                "absolute_degree": round(abs_deg, 4),
                "natal_house": natal_house,
                "is_retrograde": is_retrograde,
                "natal_aspects": natal_aspects,
            })

        return results

    def _get_moon_transit_insight(self, house: int) -> dict:
        interpretations = {
            1: "The Moon is transiting your 1st House today. Focus on self-care, personal projects, and setting intentions. Your emotions are closely tied to your physical vitality right now.",
            2: "The Moon is in your 2nd House of Wealth. You may feel emotionally attached to your finances or possessions today. Good day for budgeting or treating yourself.",
            3: "The Moon is visiting your 3rd House. Communication is key today. Expect a busy day with siblings, neighbors, or short trips. Your mind is restless.",
            4: "The Moon is in your 4th House. A perfect day to stay home, recharge, and connect with family. Emotional security is your top priority today.",
            5: "The Moon transits your 5th House. Creativity, romance, and playfulness are highlighted. Do something fun and express yourself freely.",
            6: "The Moon is in your 6th House. Focus on health routines, organization, and tackling your to-do list. You may feel a strong need to be useful today.",
            7: "The Moon transits your 7th House. Partnerships and one-on-one interactions are emotionally significant today. A great day for compromise and connection.",
            8: "The Moon is in your 8th House. You may feel more introspective or drawn to deep, intense conversations. Avoid power struggles.",
            9: "The Moon visits your 9th House. Your mind craves expansion, learning, or travel. A good day to study something new or break out of your routine.",
            10: "The Moon is in your 10th House. Your career and public image are in focus. You might feel more sensitive to how authority figures perceive you today.",
            11: "The Moon transits your 11th House. Connect with your network, friends, and community. You feel emotionally fulfilled by group activities today.",
            12: "The Moon is in your 12th House. Your energy might be low today. Take time to rest, meditate, and process your subconscious feelings before a new cycle begins."
        }
        return {
            "planet": "Moon",
            "type": "Daily Focus (Changes every 2.5 days)",
            "insight": interpretations.get(house, interpretations[1])
        }

    def _get_sun_transit_insight(self, house: int) -> dict:
        interpretations = {
            1: "The Sun is illuminating your 1st House this month. This is your personal new year. Step into the spotlight and focus on personal reinvention.",
            2: "The Sun is in your 2nd House. Your core focus this month is on building resources, stabilizing your finances, and recognizing your self-worth.",
            3: "The Sun highlights your 3rd House. A busy month for networking, writing, learning, and gathering information. Stay adaptable.",
            4: "The Sun is in your 4th House. Your energy is drawn inward toward home, family, and laying down emotional roots.",
            5: "The Sun transits your 5th House. A month of joy, creativity, and potentially romance. Allow yourself to shine and have fun.",
            6: "The Sun illuminates your 6th House. Time to get organized. Focus on your daily work routines, diet, and practical efficiency.",
            7: "The Sun is in your 7th House. The focus shifts away from 'me' to 'we'. This month is all about relationships, contracts, and finding balance with others.",
            8: "The Sun transits your 8th House. A month of transformation, deep research, and dealing with shared resources or investments.",
            9: "The Sun highlights your 9th House. You are seeking meaning, truth, and perhaps literal or philosophical travel. Expand your horizons.",
            10: "The Sun is in your 10th House. This is a peak career month. You are highly visible to bosses and the public. Push for your professional goals.",
            11: "The Sun transits your 11th House. Focus on your long-term dreams and the communities that support them. Networking is highly favored.",
            12: "The Sun is in your 12th House. A month to wrap up loose ends, rest, and prepare for a new cycle. Don't push too hard right now; trust your intuition."
        }
        return {
            "planet": "Sun",
            "type": "Monthly Theme (Changes every 30 days)",
            "insight": interpretations.get(house, interpretations[1])
        }
        
    def _get_jupiter_transit_insight(self, house: int) -> dict:
        interpretations = {
            1: "Transit Jupiter is in your 1st House. This year brings massive personal growth, optimism, and opportunities to expand your identity.",
            2: "Transit Jupiter is in your 2nd House. A highly auspicious time for financial growth. Your earning potential is expanding.",
            3: "Transit Jupiter is in your 3rd House. Your mind is hungry for knowledge. A great year for writing, speaking, and learning new skills.",
            4: "Transit Jupiter is in your 4th House. You may expand your home, buy real estate, or experience increased peace and joy in your family life.",
            5: "Transit Jupiter is in your 5th House. A fertile year for creativity, investments, and joy. Romance and artistic projects are highly favored.",
            6: "Transit Jupiter is in your 6th House. Opportunities for better working conditions or improved health routines. You may take on more daily responsibilities.",
            7: "Transit Jupiter is in your 7th House. A classic indicator of favorable partnerships, marriage, or beneficial business contracts.",
            8: "Transit Jupiter is in your 8th House. You may benefit from joint finances, inheritances, or deep psychological breakthroughs.",
            9: "Transit Jupiter is in your 9th House. A year of profound philosophical growth, higher education, or significant international travel.",
            10: "Transit Jupiter is in your 10th House. A major career peak. You are likely to receive recognition, promotion, or expanded professional influence.",
            11: "Transit Jupiter is in your 11th House. Your network is expanding. A great time to join groups or see your long-term hopes and wishes materialize.",
            12: "Transit Jupiter is in your 12th House. A time of spiritual protection. You may find great joy in solitude, meditation, or behind-the-scenes work."
        }
        return {
            "planet": "Jupiter",
            "type": "Yearly Growth (Changes every 12 months)",
            "insight": interpretations.get(house, interpretations[1])
        }

    def _get_saturn_transit_insight(self, house: int, transit_deg: float) -> dict:
        sade_sati = SadeSatiTracker.analyze(self.natal_chart, transit_deg)
        sade_sati_msg = ""
        if sade_sati.get("is_active"):
            sade_sati_msg = (
                f" ⚠️ {sade_sati['status_label']} "
                f"({sade_sati['phase_progress_percent']}% through {sade_sati['transit_saturn_sign_name']}, "
                f"~{sade_sati['estimated_days_remaining_in_phase']} days remaining in phase). "
                f"{sade_sati['summary']}"
            )

        interpretations = {
            1: "Transit Saturn in your 1st House brings heavy responsibilities and demands immense discipline. You are restructuring your entire identity.",
            2: "Transit Saturn in your 2nd House restricts finances to teach you the true value of resources. Budget carefully.",
            3: "Transit Saturn in your 3rd House requires serious mental focus. You may take on new studies or face challenges with siblings.",
            4: "Transit Saturn in your 4th House brings heavy responsibilities at home or with family. You are building emotional maturity.",
            5: "Transit Saturn in your 5th House restricts careless fun, asking you to take your creative projects or romance very seriously.",
            6: "Transit Saturn in your 6th House is excellent for hard work. Build strict health and work routines now.",
            7: "Transit Saturn in your 7th House tests relationships. Weak partnerships may end, while strong ones solidify.",
            8: "Transit Saturn in your 8th House brings deep psychological restructuring. Manage debts and shared resources carefully.",
            9: "Transit Saturn in your 9th House tests your belief systems. A time for serious study or prolonged travel for work.",
            10: "Transit Saturn in your 10th House is a peak career transit. Hard work pays off with massive authority, but failure to take responsibility brings public falls.",
            11: "Transit Saturn in your 11th House narrows your social circle to only the most reliable, serious friends.",
            12: "Transit Saturn in your 12th House is a time of spiritual isolation and wrapping up a 30-year life cycle. Rest and reflect."
        }
        
        base_insight = interpretations.get(house, "Saturn brings discipline and hard work to this area of life.")
        return {
            "planet": "Saturn",
            "type": "Karmic Lessons (Changes every 2.5 years)",
            "insight": base_insight + sade_sati_msg,
            "sade_sati": sade_sati
        }
