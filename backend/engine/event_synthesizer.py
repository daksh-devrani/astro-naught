from backend.rules.constants import SIGN_LORDS, NATURAL_BENEFICS, NATURAL_MALEFICS


class EventSynthesizer:
    """
    The Prediction Intelligence Layer.
    Fuses Classical Vedic scoring, exact KP rules, and Dasha timing into
    human-readable, confidence-weighted life event predictions.
    """

    def __init__(self, chart_data: dict, evaluator_results: dict, dasha_results: dict, house_reports: dict = None):
        from backend.interpretations.text_db import (
            get_planet_in_house_reading,
            get_lord_in_house_reading
        )
        self.get_planet_in_house_reading = get_planet_in_house_reading
        self.get_lord_in_house_reading = get_lord_in_house_reading

        self.chart = chart_data
        self.evaluator = evaluator_results or {}
        self.dasha = dasha_results
        self.house_reports = house_reports or {}

        self.kp_houses = self.chart.get("kp_houses", {})
        self.vedic_houses = self.chart.get("houses", {})
        self.kp_cusps = self.chart.get("kp_cusps", {})
        self.kp_significators = self.chart.get("kp_significators", {})
        self.planets = self.chart.get("planets", {})

    def synthesize_all(self):
        """Returns the intelligent synthesis of major life events."""
        return {
            "marriage": self.evaluate_marriage(),
            "career": self.evaluate_career(),
            "wealth": self.evaluate_wealth(),
            "health": self.evaluate_health(),
            "foreign_travel": self.evaluate_foreign_travel(),
            "d9_fruit": self.evaluate_d9_fruit()
        }

    def _get_kp_cusp(self, house_num: int) -> dict:
        """Safely retrieves KP cusp data regardless of int or str dictionary keys."""
        if house_num in self.kp_cusps:
            return self.kp_cusps.get(house_num) or {}
        return self.kp_cusps.get(str(house_num)) or {}

    def _get_house_occupants(self, house_num: int, is_vedic: bool = True) -> list:
        """Safely retrieves house occupants regardless of int or str dictionary keys."""
        houses = self.vedic_houses if is_vedic else self.kp_houses
        occupants = houses.get(house_num) if house_num in houses else houses.get(str(house_num), [])
        if isinstance(occupants, dict):
            return list(occupants.keys())
        if isinstance(occupants, list):
            return occupants
        return []

    def _get_planet_signified_houses(self, planet: str, levels: tuple = ("L1", "L2", "L3", "L4")) -> list:
        """Returns sorted integer house numbers signified by a planet across KP levels."""
        if not planet:
            return []
        sig_houses = []
        for h_key, level_map in self.kp_significators.items():
            if not isinstance(level_map, dict):
                continue
            if any(planet in level_map.get(lvl, []) for lvl in levels):
                try:
                    h_int = int(h_key)
                except (TypeError, ValueError):
                    continue
                if h_int not in sig_houses:
                    sig_houses.append(h_int)
        return sorted(sig_houses)

    def _get_house_lord_info(self, house_num: int) -> dict:
        """Determines a house's Vedic sign lord and its natal placement house."""
        asc_sign_num = self.chart.get("ascendant", {}).get("sign_number", 1)
        house_sign_num = ((asc_sign_num + house_num - 2) % 12) + 1
        lord = SIGN_LORDS.get(house_sign_num, "Sun")
        lord_data = self.planets.get(lord, {})
        return {
            "house": house_num,
            "sign_number": house_sign_num,
            "lord": lord,
            "placement_house": lord_data.get("house")
        }

    def _get_planet_dignity_score(self, planet_name: str) -> int:
        """Returns a numeric score (-4 to +3) for a planet based on dignity."""
        if planet_name not in self.planets:
            return 0

        p = self.planets[planet_name]
        score = 0
        if p.get("is_exalted"):
            score += 2
        elif p.get("is_debilitated"):
            score -= 2

        if p.get("is_vargottama"):
            score += 1
        if p.get("is_combust"):
            score -= 2

        return score

    def _get_house_occupant_score(self, house_num: int, is_vedic: bool = True) -> int:
        """Scores a house based on the natural benefics/malefics inside it."""
        occupants = self._get_house_occupants(house_num, is_vedic=is_vedic)
        score = 0
        for occ in occupants:
            if occ in NATURAL_BENEFICS:
                score += 1
            if occ in NATURAL_MALEFICS:
                score -= 1
        return score

    def _is_dasha_active(self, target_houses: list) -> bool:
        """Checks if current MD or AD lords signify the target houses."""
        if not self.dasha:
            return False

        md_lord = self.dasha.get("current_mahadasha")
        ad_lord = self.dasha.get("current_antardasha")

        for lord in (md_lord, ad_lord):
            if not lord:
                continue
            sig_houses = self._get_planet_signified_houses(lord)
            if any(th in sig_houses for th in target_houses):
                return True
        return False

    def evaluate_marriage(self):
        """Synthesizes the promise and timing of marriage."""
        vedic_score = self._get_planet_dignity_score("Venus") + self._get_house_occupant_score(7)

        kp_promise = "NEUTRAL"
        kp_score = 0.0
        seventh_cusp = self._get_kp_cusp(7)
        sub_lord = seventh_cusp.get("sub_lord")

        if sub_lord:
            sig_houses = self._get_planet_signified_houses(sub_lord)
            fav_count = sum(1 for h in sig_houses if h in (2, 7, 11))
            unfav_count = sum(1 for h in sig_houses if h in (1, 6, 10))
            if fav_count > 0 and fav_count >= unfav_count:
                kp_promise = "PROMISED"
                kp_score = 1.0
            elif unfav_count > fav_count:
                kp_promise = "DELAYED/DENIED"
                kp_score = -1.0

        dasha_active = self._is_dasha_active([2, 7, 11])
        has_conflict = (vedic_score > 1 and kp_score < 0) or (vedic_score < -1 and kp_score > 0)

        confidence = 0.5
        if kp_promise == "PROMISED" and vedic_score >= 0:
            confidence = 0.85
        elif kp_promise == "DELAYED/DENIED" and vedic_score <= 0:
            confidence = 0.85
        elif has_conflict:
            confidence = 0.45

        reasoning = []
        if vedic_score > 0:
            reasoning.append("Classical Vedic metrics show a favorable environment for partnership.")
        if kp_promise == "PROMISED":
            reasoning.append("KP Sub-Lord analysis confirms the promise of a long-term union.")
        elif kp_promise == "DELAYED/DENIED":
            reasoning.append(f"7th Cusp Sub-Lord ({sub_lord}) leans toward non-commitment houses (1, 6, 10), indicating delays or extra effort needed.")
        if dasha_active:
            reasoning.append("Current time-cycle (Dasha) is actively triggering relationship-oriented houses.")

        narrative_context = []
        ven = self.planets.get("Venus", {})
        if ven:
            narrative_context.append(f"Venus in {ven.get('sign')}: {self.get_planet_in_house_reading('Venus', ven.get('house', 7))}")

        # D9 Refinement (Fruit of Promise)
        d9_lagna = self.chart.get("ascendant", {}).get("navamsa_sign_number", 1)
        ven_d9_sign = ven.get("d9_sign_number")
        if ven_d9_sign:
            ven_d9_house = ((ven_d9_sign - d9_lagna) % 12) + 1
            if ven_d9_house in [1, 4, 7, 10, 5, 9]:
                reasoning.append("The Navamsha (D9) shows favorable 'fruit' for partnership, indicating internal satisfaction.")
            elif ven_d9_house in [6, 8, 12]:
                reasoning.append("Navamsha (D9) suggests some friction or 'karmic debt' in the internal experience of partnership.")

        seven_lord_data = self.house_reports.get("house_7", {}).get("lord_analysis", {})
        if seven_lord_data and isinstance(seven_lord_data, dict):
            narrative_context.append(f"7th Lord Rule: {seven_lord_data.get('reading', 'Stable')}")

        return {
            "topic": "Marriage & Partnership",
            "kp_verdict": kp_promise,
            "vedic_score": vedic_score,
            "dasha_active": dasha_active,
            "confidence_score": confidence,
            "has_conflict": has_conflict,
            "reasoning": reasoning,
            "narrative_context": narrative_context,
            "technical_details": f"Venus Dignity: {self._get_planet_dignity_score('Venus')}. 7H Score: {self._get_house_occupant_score(7)}.",
            "path_a": "Practicing patience and prioritizing emotional maturity will lead to a highly stabilizing long-term partnership.",
            "path_b": "If you push aggressively for a relationship without evaluating compatibility, conflicts may lead to early dissolution."
        }

    def evaluate_career(self):
        """Synthesizes career and professional success."""
        vedic_score = self._get_house_occupant_score(10) + self._get_planet_dignity_score("Sun") + self._get_planet_dignity_score("Saturn")

        tenth_cusp = self._get_kp_cusp(10)
        sub_lord = tenth_cusp.get("sub_lord")

        kp_promise = "NEUTRAL"
        kp_score = 0.0
        if sub_lord:
            sig_houses = self._get_planet_signified_houses(sub_lord)
            fav_count = sum(1 for h in sig_houses if h in (2, 6, 10, 11))
            unfav_count = sum(1 for h in sig_houses if h in (5, 8, 12))
            if fav_count > 0 and fav_count >= unfav_count:
                kp_promise = "SUCCESS_PROMISED"
                kp_score = 1.0
            elif unfav_count > fav_count:
                kp_promise = "OBSTACLES_LIKELY"
                kp_score = -1.0

        dasha_active = self._is_dasha_active([2, 6, 10, 11])
        has_conflict = (vedic_score > 1 and kp_score < 0) or (vedic_score < -1 and kp_score > 0)
        confidence = 0.90 if kp_promise == "SUCCESS_PROMISED" and vedic_score >= 0 else (0.45 if has_conflict else 0.5)

        reasoning = []
        if vedic_score > 1:
            reasoning.append("Strong classical indicators for professional rise.")
        if kp_promise == "SUCCESS_PROMISED":
            reasoning.append("KP Sub-Lord connects to powerful success houses.")
        elif kp_promise == "OBSTACLES_LIKELY":
            reasoning.append(f"10th Cusp Sub-Lord ({sub_lord}) links heavily to houses 5, 8, or 12, requiring strategic adaptability.")
        if dasha_active:
            reasoning.append("Current Dasha actively stimulates career and income houses (2, 6, 10, 11).")

        # D9 Career Fruit
        d9_lagna = self.chart.get("ascendant", {}).get("navamsa_sign_number", 1)
        sun = self.planets.get("Sun", {})
        if sun.get("d9_sign_number"):
            sun_d9_house = ((sun.get("d9_sign_number") - d9_lagna) % 12) + 1
            if sun_d9_house in [1, 10, 11]:
                reasoning.append("Navamsha (D9) confirms that professional efforts will bear significant fruit and public recognition.")

        narrative_context = []
        if sun:
            narrative_context.append(f"Sun in {sun.get('sign')}: {self.get_planet_in_house_reading('Sun', sun.get('house', 10))}")
        sat = self.planets.get("Saturn", {})
        if sat:
            narrative_context.append(f"Saturn in {sat.get('sign')}: {self.get_planet_in_house_reading('Saturn', sat.get('house', 10))}")

        return {
            "topic": "Career & Success",
            "kp_verdict": kp_promise,
            "vedic_score": vedic_score,
            "dasha_active": dasha_active,
            "confidence_score": confidence,
            "has_conflict": has_conflict,
            "reasoning": reasoning,
            "narrative_context": narrative_context,
            "technical_details": f"Sun/Saturn Score: {self._get_planet_dignity_score('Sun') + self._get_planet_dignity_score('Saturn')}.",
            "path_a": "Sticking to structured, disciplined work will yield steady growth.",
            "path_b": "Chasing quick gains will trigger disruptive energy."
        }

    def evaluate_wealth(self):
        """Synthesizes financial accumulation, liquid gains, and wealth yogas."""
        h2_occupants = self._get_house_occupants(2)
        h11_occupants = self._get_house_occupants(11)
        h2_score = self._get_house_occupant_score(2)
        h11_score = self._get_house_occupant_score(11)
        jup_score = self._get_planet_dignity_score("Jupiter")
        ven_score = self._get_planet_dignity_score("Venus")

        dhana_yogas = self.evaluator.get("dhana_yogas", []) if isinstance(self.evaluator, dict) else []
        dhana_count = len(dhana_yogas) if isinstance(dhana_yogas, list) else 0

        vedic_score = h2_score + h11_score + jup_score + ven_score + dhana_count

        # Analyze 2nd & 11th KP Cusp Sub-Lords
        cusp_2 = self._get_kp_cusp(2)
        cusp_11 = self._get_kp_cusp(11)
        sub_2 = cusp_2.get("sub_lord")
        sub_11 = cusp_11.get("sub_lord")

        sig_2 = self._get_planet_signified_houses(sub_2)
        sig_11 = self._get_planet_signified_houses(sub_11)

        fav_houses = {2, 6, 10, 11}
        unfav_houses = {5, 8, 12}

        fav_hits = sum(1 for h in sig_2 if h in fav_houses) + sum(1 for h in sig_11 if h in fav_houses)
        unfav_hits = sum(1 for h in sig_2 if h in unfav_houses) + sum(1 for h in sig_11 if h in unfav_houses)

        kp_promise = "MODERATE"
        kp_score = 0.0
        if fav_hits >= 2 and fav_hits > unfav_hits:
            kp_promise = "PROMISED"
            kp_score = 1.0
        elif unfav_hits > fav_hits and fav_hits <= 1:
            kp_promise = "OBSTACLES_LIKELY"
            kp_score = -1.0

        dasha_active = self._is_dasha_active([2, 6, 10, 11])
        has_conflict = (vedic_score > 1 and kp_score < 0) or (vedic_score < -1 and kp_score > 0)

        confidence = 0.60
        if kp_promise == "PROMISED" and vedic_score >= 1:
            confidence = 0.88
        elif kp_promise == "PROMISED" or (dhana_count > 0 and vedic_score > 0):
            confidence = 0.78
        elif kp_promise == "OBSTACLES_LIKELY" and vedic_score <= 0:
            confidence = 0.75
        elif has_conflict:
            confidence = 0.45

        reasoning = []
        if sub_2:
            reasoning.append(f"2nd Cusp Sub-Lord ({sub_2}) signifies houses {sig_2 or ['none']}.")
        if sub_11:
            reasoning.append(f"11th Cusp Sub-Lord ({sub_11}) signifies houses {sig_11 or ['none']}.")
        if h2_occupants:
            reasoning.append(f"2nd House occupants ({', '.join(h2_occupants)}) directly shape savings and asset buildup.")
        if h11_occupants:
            reasoning.append(f"11th House occupants ({', '.join(h11_occupants)}) drive liquid gains and network income.")
        if jup_score > 0 or ven_score > 0:
            reasoning.append("Strong natural wealth benefics (Jupiter/Venus) bolster financial expansion and comfort.")
        elif jup_score < 0 or ven_score < 0:
            reasoning.append("Afflicted Jupiter or Venus dignity calls for disciplined budgeting and avoiding over-leverage.")
        if dhana_count > 0:
            yoga_names = ", ".join(y.get("description", y.get("name", "Dhana Yoga")) for y in dhana_yogas[:2])
            reasoning.append(f"{dhana_count} Dhana Yoga(s) detected: {yoga_names}")
        if dasha_active:
            reasoning.append("Current Mahadasha/Antardasha activates wealth and gain houses (2, 6, 10, 11).")
        if not reasoning:
            reasoning.append("Balanced 2nd and 11th house indicators point to steady, effort-driven accumulation.")

        narrative_context = []
        h2_lord_info = self._get_house_lord_info(2)
        h11_lord_info = self._get_house_lord_info(11)
        if h2_lord_info.get("placement_house"):
            narrative_context.append(
                f"2nd Lord ({h2_lord_info['lord']}) in House {h2_lord_info['placement_house']}: "
                f"{self.get_lord_in_house_reading(2, h2_lord_info['placement_house'])}"
            )
        if h11_lord_info.get("placement_house"):
            narrative_context.append(
                f"11th Lord ({h11_lord_info['lord']}) in House {h11_lord_info['placement_house']}: "
                f"{self.get_lord_in_house_reading(11, h11_lord_info['placement_house'])}"
            )
        jup = self.planets.get("Jupiter", {})
        if jup:
            narrative_context.append(f"Jupiter in {jup.get('sign')}: {self.get_planet_in_house_reading('Jupiter', jup.get('house', 2))}")
        ven = self.planets.get("Venus", {})
        if ven:
            narrative_context.append(f"Venus in {ven.get('sign')}: {self.get_planet_in_house_reading('Venus', ven.get('house', 11))}")

        return {
            "topic": "Wealth & Assets",
            "kp_verdict": kp_promise,
            "vedic_score": vedic_score,
            "dasha_active": dasha_active,
            "confidence_score": confidence,
            "has_conflict": has_conflict,
            "reasoning": reasoning,
            "narrative_context": narrative_context,
            "technical_details": (
                f"2H/11H Occupant Score: {h2_score + h11_score}. "
                f"Jupiter/Venus Dignity: {jup_score + ven_score}. "
                f"Dhana Yogas: {dhana_count}. 2C/11C Sub-Lords: {sub_2}/{sub_11}."
            ),
            "path_a": "Compounding disciplined cashflow, diversified core assets, and network partnerships unlocks sustained wealth.",
            "path_b": "Impulsive speculation or unmonitored lifestyle leaks during weak transit/dasha windows can erode reserves."
        }

    def evaluate_health(self):
        """Synthesizes physical vitality, constitutional resilience, and health watchpoints."""
        lagna_info = self._get_house_lord_info(1)
        lagna_lord = lagna_info["lord"]
        lagna_placement = lagna_info.get("placement_house")

        lagna_lord_score = self._get_planet_dignity_score(lagna_lord)
        sun_score = self._get_planet_dignity_score("Sun")
        moon_score = self._get_planet_dignity_score("Moon")
        h1_score = self._get_house_occupant_score(1)

        placement_mod = 0
        if lagna_placement in (1, 4, 5, 7, 9, 10):
            placement_mod = 1
        elif lagna_placement in (6, 8, 12):
            placement_mod = -1

        vedic_score = lagna_lord_score + sun_score + moon_score + h1_score + placement_mod

        cusp_1 = self._get_kp_cusp(1)
        cusp_6 = self._get_kp_cusp(6)
        cusp_8 = self._get_kp_cusp(8)
        cusp_12 = self._get_kp_cusp(12)

        sub_1 = cusp_1.get("sub_lord")
        sub_6 = cusp_6.get("sub_lord")
        sub_8 = cusp_8.get("sub_lord")
        sub_12 = cusp_12.get("sub_lord")

        sig_1 = self._get_planet_signified_houses(sub_1)
        vital_hits = sum(1 for h in sig_1 if h in (1, 5, 11))
        stress_hits = sum(1 for h in sig_1 if h in (6, 8, 12))

        kp_promise = "STABLE"
        kp_score = 0.0
        if vital_hits > stress_hits:
            kp_promise = "VITALITY_STRONG"
            kp_score = 1.0
        elif stress_hits > vital_hits:
            kp_promise = "NEEDS_CARE"
            kp_score = -1.0

        dasha_vital = self._is_dasha_active([1, 5, 11])
        dasha_stress = self._is_dasha_active([6, 8, 12])
        dasha_active = dasha_vital or dasha_stress

        has_conflict = (vedic_score > 1 and kp_score < 0) or (vedic_score < -1 and kp_score > 0)
        confidence = 0.65
        if kp_promise == "VITALITY_STRONG" and vedic_score >= 1:
            confidence = 0.85
        elif kp_promise == "NEEDS_CARE" and vedic_score <= 0:
            confidence = 0.78
        elif has_conflict:
            confidence = 0.45

        reasoning = []
        if sub_1:
            reasoning.append(f"1st Cusp Sub-Lord ({sub_1}) signifies houses {sig_1 or ['none']}.")
        if lagna_placement:
            reasoning.append(f"Ascendant Lord ({lagna_lord}) sits in House {lagna_placement} (dignity score {lagna_lord_score:+d}).")
        if sun_score >= 1 and moon_score >= 0:
            reasoning.append("Strong Sun and steady Moon support physical vitality and mental equilibrium.")
        elif sun_score < 0 or moon_score < 0:
            reasoning.append("Vulnerable Sun or Moon dignity suggests prioritizing sleep, nervous-system rest, and stress recovery.")
        if dasha_stress:
            reasoning.append("Current Dasha touches 6th/8th/12th houses—routine checkups and preventive wellness are especially valuable.")
        elif dasha_vital:
            reasoning.append("Current Dasha activates vitality houses (1, 5, 11), supporting recovery and physical momentum.")

        narrative_context = []
        if lagna_lord in self.planets:
            narrative_context.append(
                f"Ascendant Lord {lagna_lord} in House {lagna_placement or 1}: "
                f"{self.get_planet_in_house_reading(lagna_lord, lagna_placement or 1)}"
            )
        moon = self.planets.get("Moon", {})
        if moon:
            narrative_context.append(f"Moon in {moon.get('sign')}: {self.get_planet_in_house_reading('Moon', moon.get('house', 1))}")
        sun = self.planets.get("Sun", {})
        if sun:
            narrative_context.append(f"Sun in {sun.get('sign')}: {self.get_planet_in_house_reading('Sun', sun.get('house', 1))}")

        return {
            "topic": "Health & Vitality",
            "kp_verdict": kp_promise,
            "vedic_score": vedic_score,
            "dasha_active": dasha_active,
            "confidence_score": confidence,
            "has_conflict": has_conflict,
            "reasoning": reasoning,
            "narrative_context": narrative_context,
            "technical_details": (
                f"Lagna Lord ({lagna_lord}) Dignity: {lagna_lord_score}. "
                f"Sun/Moon Dignity: {sun_score}/{moon_score}. "
                f"1C/6C/8C/12C Sub-Lords: {sub_1}/{sub_6}/{sub_8}/{sub_12}."
            ),
            "path_a": "Consistent sleep rhythms, preventive nutrition, and moderate daily movement sustain strong lifelong vitality.",
            "path_b": "Ignoring stress signals or overworking through exhaustion during 6/8/12 transits invites preventable burnout."
        }

    def evaluate_foreign_travel(self):
        """Synthesizes long-distance travel, relocation, and overseas settlement prospects."""
        cusp_3 = self._get_kp_cusp(3)
        cusp_9 = self._get_kp_cusp(9)
        cusp_12 = self._get_kp_cusp(12)

        sub_3 = cusp_3.get("sub_lord")
        sub_9 = cusp_9.get("sub_lord")
        sub_12 = cusp_12.get("sub_lord")

        sig_12 = self._get_planet_signified_houses(sub_12)
        sig_9 = self._get_planet_signified_houses(sub_9)

        travel_houses = {3, 9, 12}
        domestic_houses = {2, 4, 11}

        fav_hits = sum(1 for h in sig_12 if h in travel_houses) + sum(1 for h in sig_9 if h in travel_houses)
        dom_hits = sum(1 for h in sig_12 if h in domestic_houses)

        kp_promise = "NEUTRAL"
        kp_score = 0.0
        if (9 in sig_12 and 12 in sig_12) or fav_hits >= 3:
            kp_promise = "PROMISED"
            kp_score = 1.0
        elif fav_hits > dom_hits and fav_hits >= 1:
            kp_promise = "POSSIBLE"
            kp_score = 0.5
        elif dom_hits > fav_hits and fav_hits == 0:
            kp_promise = "DOMESTIC_ANCHORED"
            kp_score = -1.0

        # Vedic alignment: Rahu, Moon, 9th & 12th Lords
        vedic_score = 0
        rahu = self.planets.get("Rahu", {})
        moon = self.planets.get("Moon", {})
        h9_lord_info = self._get_house_lord_info(9)
        h12_lord_info = self._get_house_lord_info(12)

        rahu_house = rahu.get("house")
        moon_house = moon.get("house")
        moon_sign_num = moon.get("sign_number")

        if rahu_house in (3, 9, 12):
            vedic_score += 2
        elif rahu_house in (1, 7, 10):
            vedic_score += 1

        if moon_house in (3, 9, 12):
            vedic_score += 1
        if moon_sign_num in (1, 4, 7, 10):  # Movable / Cardinal signs favor movement
            vedic_score += 1

        if h9_lord_info.get("placement_house") in (3, 9, 12):
            vedic_score += 1
        if h12_lord_info.get("placement_house") in (3, 9, 12):
            vedic_score += 1

        dasha_active = self._is_dasha_active([3, 9, 12])
        has_conflict = (vedic_score >= 3 and kp_score < 0) or (vedic_score == 0 and kp_score > 0.5)

        confidence = 0.60
        if kp_promise == "PROMISED" and vedic_score >= 2:
            confidence = 0.86
        elif kp_promise in ("PROMISED", "POSSIBLE") and vedic_score >= 1:
            confidence = 0.75
        elif kp_promise == "DOMESTIC_ANCHORED" and vedic_score <= 1:
            confidence = 0.75
        elif has_conflict:
            confidence = 0.48

        reasoning = []
        if sub_12:
            reasoning.append(f"12th Cusp Sub-Lord ({sub_12}) signifies houses {sig_12 or ['none']}.")
        if sub_9:
            reasoning.append(f"9th Cusp Sub-Lord ({sub_9}) signifies houses {sig_9 or ['none']}.")
        if rahu_house in (3, 9, 12):
            reasoning.append(f"Rahu in House {rahu_house} strongly stimulates foreign horizons and cross-cultural opportunities.")
        if moon_sign_num in (1, 4, 7, 10):
            reasoning.append("Natal Moon in a movable (Chara) sign favors travel, relocation, and adaptability abroad.")
        if h9_lord_info.get("placement_house") in (3, 9, 12) or h12_lord_info.get("placement_house") in (3, 9, 12):
            reasoning.append("9th/12th house lords connect directly with travel axes, supporting long-distance journeys or overseas ties.")
        if dasha_active:
            reasoning.append("Current Dasha activates travel and distant-land houses (3, 9, 12).")

        narrative_context = []
        if rahu:
            narrative_context.append(f"Rahu in {rahu.get('sign')}: {self.get_planet_in_house_reading('Rahu', rahu_house or 9)}")
        if h12_lord_info.get("placement_house"):
            narrative_context.append(
                f"12th Lord ({h12_lord_info['lord']}) in House {h12_lord_info['placement_house']}: "
                f"{self.get_lord_in_house_reading(12, h12_lord_info['placement_house'])}"
            )
        if h9_lord_info.get("placement_house"):
            narrative_context.append(
                f"9th Lord ({h9_lord_info['lord']}) in House {h9_lord_info['placement_house']}: "
                f"{self.get_lord_in_house_reading(9, h9_lord_info['placement_house'])}"
            )

        return {
            "topic": "Foreign Travel & Settlement",
            "kp_verdict": kp_promise,
            "vedic_score": vedic_score,
            "dasha_active": dasha_active,
            "confidence_score": confidence,
            "has_conflict": has_conflict,
            "reasoning": reasoning,
            "narrative_context": narrative_context,
            "technical_details": (
                f"3C/9C/12C Sub-Lords: {sub_3}/{sub_9}/{sub_12}. "
                f"Rahu House: {rahu_house}. Moon House: {moon_house}."
            ),
            "path_a": "Pursuing international education, remote global collaborations, or planned relocation during 3/9/12 Dashas expands fortune.",
            "path_b": "Unplanned moves without legal/financial preparation or ignoring homeland responsibilities may feel uprooting."
        }

    def evaluate_d9_fruit(self):
        """Specially analyzes the D9 (Navamsha) for internal strength and fruits."""
        d9_lagna = self.chart.get("ascendant", {}).get("navamsa_sign_number", 1)
        d9_lagna_sign = self.chart.get("ascendant", {}).get("navamsa_sign", "Unknown")

        vargottama_planets = [p for p, data in self.planets.items() if data.get("is_vargottama")]
        pushkara_planets = [p for p, data in self.planets.items() if data.get("is_pushkara")]

        reasoning = []
        if vargottama_planets:
            reasoning.append(f"Vargottama planets found: {', '.join(vargottama_planets)}. These planets are in harmony with your soul's purpose and give consistent results.")

        if pushkara_planets:
            reasoning.append(f"Pushkara Navamsha detected for: {', '.join(pushkara_planets)}. This brings a 'healing' or regenerative quality to their significations.")

        d9_lagna_lord = SIGN_LORDS.get(d9_lagna)
        d9_verdict = "STABLE"
        if d9_lagna_lord in vargottama_planets:
            d9_verdict = "EXCEPTIONAL"
            reasoning.append(f"D9 Lagna Lord ({d9_lagna_lord}) is Vargottama, indicating a very strong 'internal foundation' and resilience.")

        benefics_in_d9_kendras = []
        for p in ["Jupiter", "Venus", "Mercury", "Moon"]:
            p_data = self.planets.get(p, {})
            d9_sign = p_data.get("d9_sign_number")
            if d9_sign:
                d9_house = ((d9_sign - d9_lagna) % 12) + 1
                if d9_house in [1, 4, 7, 10]:
                    benefics_in_d9_kendras.append(p)

        if benefics_in_d9_kendras:
            reasoning.append(f"Benefics in D9 Kendras: {', '.join(benefics_in_d9_kendras)}. This promises a life where internal peace and happiness are high.")

        return {
            "topic": "Navamsha & Core Strength",
            "kp_verdict": d9_verdict,
            "vedic_score": len(vargottama_planets) + len(pushkara_planets),
            "dasha_active": False,
            "confidence_score": 0.85,
            "has_conflict": False,
            "reasoning": reasoning,
            "narrative_context": [f"Navamsha Lagna: {d9_lagna_sign}"],
            "technical_details": f"Vargottama: {len(vargottama_planets)}, Pushkara: {len(pushkara_planets)}.",
            "path_a": "Focus on your internal intuition (D9) to guide your external actions (D1).",
            "path_b": "Ignoring the 'soul's' needs and focusing only on material gains may lead to internal burnout."
        }
