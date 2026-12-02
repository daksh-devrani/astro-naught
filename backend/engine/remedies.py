class RemedyEngine:
    """
    Holistic Vedic Remedial Engine.
    Generates personalized Gemstone (Ratna), Rudraksha, and Mantra recommendations
    from natal chart dignity, house lordships, planetary afflictions, and Moon attributes.
    """

    SIGN_NAMES = [
        "Aries", "Taurus", "Gemini", "Cancer",
        "Leo", "Virgo", "Libra", "Scorpio",
        "Sagittarius", "Capricorn", "Aquarius", "Pisces",
    ]

    SIGN_TO_NUM = {name: idx + 1 for idx, name in enumerate(SIGN_NAMES)}

    SIGN_LORDS = {
        1: "Mars",
        2: "Venus",
        3: "Mercury",
        4: "Moon",
        5: "Sun",
        6: "Mercury",
        7: "Venus",
        8: "Mars",
        9: "Jupiter",
        10: "Saturn",
        11: "Saturn",
        12: "Jupiter",
    }

    # Ascendants that possess a true Yogakaraka (planet ruling both Kendra & Trikona)
    YOGAKARAKA_BY_ASC = {
        2: "Saturn",   # Taurus: rules 9th & 10th
        4: "Mars",     # Cancer: rules 5th & 10th
        5: "Mars",     # Leo: rules 4th & 9th
        7: "Saturn",   # Libra: rules 4th & 5th
        10: "Venus",   # Capricorn: rules 5th & 10th
        11: "Venus",   # Aquarius: rules 4th & 9th
    }

    GEMSTONE_DATA = {
        "Sun": {
            "gemstone": "Ruby (Manik)",
            "substitute": "Red Garnet",
            "weight_ratti": "3.25 - 5.25 Ratti",
            "metal": "Gold",
            "finger": "Ring finger",
            "wearing_day": "Sunday",
        },
        "Moon": {
            "gemstone": "Pearl (Moti)",
            "substitute": "Moonstone",
            "weight_ratti": "5.25 - 7.25 Ratti",
            "metal": "Silver",
            "finger": "Little finger",
            "wearing_day": "Monday",
        },
        "Mars": {
            "gemstone": "Red Coral (Moonga)",
            "substitute": "Carnelian",
            "weight_ratti": "5.25 - 7.25 Ratti",
            "metal": "Gold or Copper",
            "finger": "Ring finger",
            "wearing_day": "Tuesday",
        },
        "Mercury": {
            "gemstone": "Emerald (Panna)",
            "substitute": "Peridot",
            "weight_ratti": "4.25 - 6.25 Ratti",
            "metal": "Gold",
            "finger": "Little finger",
            "wearing_day": "Wednesday",
        },
        "Jupiter": {
            "gemstone": "Yellow Sapphire (Pukhraj)",
            "substitute": "Citrine",
            "weight_ratti": "4.25 - 6.25 Ratti",
            "metal": "Gold",
            "finger": "Index finger",
            "wearing_day": "Thursday",
        },
        "Venus": {
            "gemstone": "Diamond / White Sapphire",
            "substitute": "Zircon",
            "weight_ratti": "1.00 - 1.50 Ratti (Diamond) / 4.25 - 6.25 Ratti (White Sapphire)",
            "metal": "Silver or Platinum",
            "finger": "Middle or Little finger",
            "wearing_day": "Friday",
        },
        "Saturn": {
            "gemstone": "Blue Sapphire (Neelam)",
            "substitute": "Amethyst",
            "weight_ratti": "4.25 - 5.25 Ratti",
            "metal": "Silver or Iron",
            "finger": "Middle finger",
            "wearing_day": "Saturday",
        },
    }

    RUDRAKSHA_DATA = {
        "Sun": {
            "mukhi": "1 Mukhi",
            "planet": "Sun",
            "deity": "Lord Shiva (Paramashiva)",
            "benefit": "Enhances confidence, spiritual clarity, leadership, and vitality.",
        },
        "Moon": {
            "mukhi": "2 Mukhi",
            "planet": "Moon",
            "deity": "Ardhanarishvara (Shiva-Shakti)",
            "benefit": "Calms emotional turbulence, promotes inner peace, and nurtures relationships.",
        },
        "Mars": {
            "mukhi": "3 Mukhi",
            "planet": "Mars",
            "deity": "Agni Deva",
            "benefit": "Burns karmic inertia and builds courage, drive, and decisive energy.",
        },
        "Mercury": {
            "mukhi": "4 Mukhi",
            "planet": "Mercury",
            "deity": "Lord Brahma",
            "benefit": "Sharpens intellect, memory, articulation, and analytical focus.",
        },
        "Jupiter": {
            "mukhi": "5 Mukhi",
            "planet": "Jupiter",
            "deity": "Kalagni Rudra (Lord Shiva)",
            "benefit": "Cultivates wisdom, calm health, protection, and dharmic growth.",
        },
        "Venus": {
            "mukhi": "6 Mukhi",
            "planet": "Venus",
            "deity": "Lord Kartikeya",
            "benefit": "Restores creative grace, attraction, emotional steadiness, and focus.",
        },
        "Saturn": {
            "mukhi": "7 Mukhi",
            "planet": "Saturn",
            "deity": "Goddess Mahalakshmi",
            "benefit": "Supports steady discipline, patience, material stability, and relief from delays.",
        },
        "Rahu": {
            "mukhi": "8 Mukhi",
            "planet": "Rahu",
            "deity": "Lord Ganesha",
            "benefit": "Clears sudden obstacles, grounds restless ambition, and sharpens intuition.",
        },
        "Ketu": {
            "mukhi": "9 Mukhi",
            "planet": "Ketu",
            "deity": "Goddess Durga",
            "benefit": "Grants fearlessness, spiritual insight, and protection from hidden stress.",
        },
        "Saturn_Heavy": {
            "mukhi": "14 Mukhi",
            "planet": "Saturn",
            "deity": "Lord Hanuman / Maha Rudra",
            "benefit": "Provides deep resilience, foresight, and protection during Sade Sati or heavy Saturn afflictions.",
        },
    }

    MANTRA_DATA = {
        "Sun": {
            "beej_mantra": "Om Hraam Hreem Hraum Sah Suryaya Namah",
            "vedic_mantra": "Om Akrishnena Rajasa Vartamano Niveshayan Amritam Martyam Cha",
            "deity": "Lord Surya",
            "japa_count": 7000,
            "best_day": "Sunday",
        },
        "Moon": {
            "beej_mantra": "Om Shraam Shreem Shraum Sah Chandraya Namah",
            "vedic_mantra": "Om Imam Deva Asapatnam Suvadhwam Mahate Kshatraya",
            "deity": "Lord Chandra / Lord Shiva",
            "japa_count": 11000,
            "best_day": "Monday",
        },
        "Mars": {
            "beej_mantra": "Om Kraam Kreem Kraum Sah Bhaumaya Namah",
            "vedic_mantra": "Om Agnir Murdha Divah Kakut Patih Prithivya Ayam",
            "deity": "Lord Mangala / Lord Hanuman",
            "japa_count": 10000,
            "best_day": "Tuesday",
        },
        "Mercury": {
            "beej_mantra": "Om Braam Breem Braum Sah Budhaya Namah",
            "vedic_mantra": "Om Udbudhyasvaagne Prati Jagrihi Tvam Ishtapurte Sam Srijetham",
            "deity": "Lord Budha / Lord Vishnu",
            "japa_count": 9000,
            "best_day": "Wednesday",
        },
        "Jupiter": {
            "beej_mantra": "Om Graam Greem Graum Sah Gurave Namah",
            "vedic_mantra": "Om Brihaspate Ati Yad Aryo Arhad Dyumad Vibhati Kratumajjaneshu",
            "deity": "Lord Brihaspati / Dakshinamurthy",
            "japa_count": 19000,
            "best_day": "Thursday",
        },
        "Venus": {
            "beej_mantra": "Om Draam Dreem Draum Sah Shukraya Namah",
            "vedic_mantra": "Om Annat Parisruto Rasam Brahmana Vyapibat Kshatram",
            "deity": "Goddess Mahalakshmi / Shukracharya",
            "japa_count": 16000,
            "best_day": "Friday",
        },
        "Saturn": {
            "beej_mantra": "Om Praam Preem Praum Sah Shanaischaraya Namah",
            "vedic_mantra": "Om Sham No Devir Abhishtaya Apo Bhavantu Pitaye",
            "deity": "Lord Shani / Lord Hanuman",
            "japa_count": 23000,
            "best_day": "Saturday",
        },
        "Rahu": {
            "beej_mantra": "Om Bhraam Bhreem Bhraum Sah Rahave Namah",
            "vedic_mantra": "Om Kaya Nashchitra Aabhuvad Ooti Sada Vridhah Sakha",
            "deity": "Goddess Durga / Goddess Saraswati",
            "japa_count": 18000,
            "best_day": "Saturday",
        },
        "Ketu": {
            "beej_mantra": "Om Sraam Sreem Sraum Sah Ketave Namah",
            "vedic_mantra": "Om Ketum Krinvan Aketave Pesho Marya Apeshase",
            "deity": "Lord Ganesha",
            "japa_count": 17000,
            "best_day": "Tuesday",
        },
    }

    @classmethod
    def _resolve_ascendant_sign_number(cls, chart_data: dict) -> int:
        asc_data = chart_data.get("ascendant") or {}
        sign_num = asc_data.get("sign_number")
        if isinstance(sign_num, (int, float)) and 1 <= int(sign_num) <= 12:
            return int(sign_num)

        sign_name = asc_data.get("sign")
        if sign_name in cls.SIGN_TO_NUM:
            return cls.SIGN_TO_NUM[sign_name]

        kp_cusps = chart_data.get("kp_cusps") or {}
        cusp_1 = kp_cusps.get(1) if 1 in kp_cusps else kp_cusps.get("1")
        if isinstance(cusp_1, dict):
            c_num = cusp_1.get("sign_number")
            if isinstance(c_num, (int, float)) and 1 <= int(c_num) <= 12:
                return int(c_num)
            c_sign = cusp_1.get("sign")
            if c_sign in cls.SIGN_TO_NUM:
                return cls.SIGN_TO_NUM[c_sign]

        return 1

    @classmethod
    def _house_lord_map(cls, asc_sign_num: int) -> dict[int, str]:
        return {
            h: cls.SIGN_LORDS[((asc_sign_num - 1 + h - 1) % 12) + 1]
            for h in range(1, 13)
        }

    @classmethod
    def _planet_flags(cls, p_data: dict) -> dict:
        house = p_data.get("house_vedic")
        if house is None:
            house = p_data.get("house")

        is_deb = bool(p_data.get("is_debilitated", False) or p_data.get("is_navamsa_debilitated", False))
        is_combust = bool(p_data.get("is_combust", False))
        is_retro = bool(p_data.get("is_retrograde", False) or p_data.get("retrograde", False))
        is_dusthana = house in (6, 8, 12)
        is_exalted = bool(p_data.get("is_exalted", False))

        reasons = []
        severity = 0
        if is_deb:
            reasons.append("debilitated in sign/Navamsa")
            severity += 4
        if is_combust:
            reasons.append("combust near the Sun")
            severity += 3
        if is_retro:
            reasons.append("retrograde (karmic intensification)")
            severity += 2
        if is_dusthana:
            reasons.append(f"placed in the {house}th Dusthana house")
            severity += 2

        return {
            "house": house,
            "is_debilitated": is_deb,
            "is_combust": is_combust,
            "is_retrograde": is_retro,
            "is_dusthana": is_dusthana,
            "is_exalted": is_exalted,
            "is_afflicted": bool(reasons),
            "severity": severity,
            "reasons": reasons,
        }

    @classmethod
    def _build_gemstone_entry(cls, planet: str, reason: str) -> dict:
        info = cls.GEMSTONE_DATA[planet]
        return {
            "gemstone": info["gemstone"],
            "planet": planet,
            "substitute": info["substitute"],
            "weight_ratti": info["weight_ratti"],
            "metal": info["metal"],
            "finger": info["finger"],
            "wearing_day": info["wearing_day"],
            "reason": reason,
        }

    @classmethod
    def generate_remedies(cls, chart_data: dict) -> dict:
        """
        Generates personalized Gemstones, Rudraksha, and Mantra remedies
        based on ascendant sign, planetary conditions, and Moon attributes.
        """
        chart_data = chart_data or {}
        asc_sign_num = cls._resolve_ascendant_sign_number(chart_data)
        asc_sign_name = cls.SIGN_NAMES[asc_sign_num - 1]
        planets = chart_data.get("planets") or {}
        moon_attrs = chart_data.get("moon_attributes") or {}

        house_lords = cls._house_lord_map(asc_sign_num)
        lagna_lord = house_lords[1]
        fifth_lord = house_lords[5]
        ninth_lord = house_lords[9]
        yogakaraka = cls.YOGAKARAKA_BY_ASC.get(asc_sign_num)

        # Dusthana ownership per planet
        dusthana_houses_by_planet: dict[str, list[int]] = {}
        for h in (6, 8, 12):
            lord = house_lords[h]
            dusthana_houses_by_planet.setdefault(lord, []).append(h)

        # Analyze planetary states
        planet_states = {
            p_name: cls._planet_flags(p_data)
            for p_name, p_data in planets.items()
            if isinstance(p_data, dict)
        }

        # 1. Gemstones
        # Primary: Lagna Lord (or Yogakaraka if Lagna Lord is already exalted/unafflicted and Yogakaraka needs boost)
        lagna_state = planet_states.get(lagna_lord, {})
        yk_state = planet_states.get(yogakaraka, {}) if yogakaraka else {}

        if (
            yogakaraka
            and yogakaraka != lagna_lord
            and lagna_state.get("is_exalted")
            and not lagna_state.get("is_afflicted")
            and yk_state.get("is_afflicted")
        ):
            primary_planet = yogakaraka
            primary_reason = (
                f"Activates your Yogakaraka {yogakaraka} (ruling Kendra & Trikona for {asc_sign_name} Lagna) "
                f"while supporting it through {', '.join(yk_state.get('reasons', []))}."
            )
        else:
            primary_planet = lagna_lord
            if lagna_state.get("is_afflicted"):
                primary_reason = (
                    f"Strengthens your Lagna Lord {lagna_lord} for {asc_sign_name} Ascendant, "
                    f"which is currently {', '.join(lagna_state['reasons'])}."
                )
            else:
                primary_reason = (
                    f"Empowers your Lagna Lord {lagna_lord} (1st house ruler of {asc_sign_name} Ascendant) "
                    "to boost vitality, clarity, and overall chart resilience."
                )

        if primary_planet == "Saturn":
            primary_reason += " Conduct a 3-day trial before permanent setting."

        primary_gemstone = cls._build_gemstone_entry(primary_planet, primary_reason)

        # Secondary: 9th or 5th Lord (different from primary, preferring Yogakaraka or non-Dusthana / benefic ruler)
        natural_benefics = {"Jupiter", "Venus", "Mercury", "Moon"}
        trikona_candidates = []
        for h_num, lord in ((9, ninth_lord), (5, fifth_lord), (1, lagna_lord)):
            if lord != primary_planet and lord in cls.GEMSTONE_DATA:
                is_clean = lord not in dusthana_houses_by_planet or lord == yogakaraka
                is_benefic = lord in natural_benefics
                rank = 0 if lord == yogakaraka else (1 if is_clean else (2 if is_benefic else 3))
                trikona_candidates.append((rank, h_num, lord))

        trikona_candidates.sort(key=lambda item: item[0])
        _, sec_house, secondary_planet = trikona_candidates[0]
        sec_state = planet_states.get(secondary_planet, {})
        sec_role = "Yogakaraka & Trikona" if secondary_planet == yogakaraka else f"{sec_house}th Trikona"
        if sec_state.get("is_afflicted"):
            secondary_reason = (
                f"Supports your {sec_role} Lord {secondary_planet}, which is {', '.join(sec_state['reasons'])}, "
                "enhancing fortune, dharma, and auspicious momentum."
            )
        else:
            secondary_reason = (
                f"Amplifies your {sec_role} Lord {secondary_planet} for {asc_sign_name} Ascendant "
                "to unlock fortune, wisdom, and creative blessings."
            )
        if secondary_planet == "Saturn":
            secondary_reason += " Conduct a 3-day trial before permanent setting."

        secondary_gemstone = cls._build_gemstone_entry(secondary_planet, secondary_reason)

        # Avoid Gemstones: Dusthana lords (6, 8, 12) unless Lagna/Yogakaraka/selected Trikona
        exempt_planets = {lagna_lord, primary_planet, secondary_planet}
        if yogakaraka:
            exempt_planets.add(yogakaraka)

        avoid_gemstones = []
        seen_avoid = set()
        for h in (6, 8, 12):
            lord = house_lords[h]
            if lord in exempt_planets or lord in seen_avoid or lord not in cls.GEMSTONE_DATA:
                continue
            seen_avoid.add(lord)
            ruled = dusthana_houses_by_planet[lord]
            houses_label = " & ".join(f"{num}th" for num in ruled)
            avoid_gemstones.append({
                "planet": lord,
                "gemstone": cls.GEMSTONE_DATA[lord]["gemstone"],
                "reason": (
                    f"Rules the {houses_label} Dusthana house(s) for {asc_sign_name} Ascendant; "
                    "amplifying it with a gemstone can intensify obstacles or hidden strain."
                ),
            })

        # 2. Rudraksha (2-3 personalized items)
        moon_data = planets.get("Moon") if isinstance(planets.get("Moon"), dict) else {}
        moon_sign_num = moon_data.get("sign_number")
        if not isinstance(moon_sign_num, (int, float)) and moon_data.get("sign") in cls.SIGN_TO_NUM:
            moon_sign_num = cls.SIGN_TO_NUM[moon_data["sign"]]
        moon_lord = cls.SIGN_LORDS.get(int(moon_sign_num), "Moon") if moon_sign_num else "Moon"

        saturn_data = planets.get("Saturn") if isinstance(planets.get("Saturn"), dict) else {}
        sat_sign_num = saturn_data.get("sign_number")
        if not isinstance(sat_sign_num, (int, float)) and saturn_data.get("sign") in cls.SIGN_TO_NUM:
            sat_sign_num = cls.SIGN_TO_NUM[saturn_data["sign"]]

        saturn_state = planet_states.get("Saturn", {})
        moon_state = planet_states.get("Moon", {})
        moon_saturn_pressure = bool(
            moon_sign_num
            and sat_sign_num
            and ((int(moon_sign_num) - int(sat_sign_num)) % 12) in (0, 1, 11)
        )
        heavy_saturn_affliction = (
            saturn_state.get("severity", 0) >= 3
            or (saturn_state.get("is_afflicted") and moon_saturn_pressure)
            or (moon_saturn_pressure and moon_state.get("is_afflicted"))
        )

        rudraksha_list = []
        used_mukhis = set()

        def add_rudraksha(key: str, reason: str):
            if len(rudraksha_list) >= 3:
                return
            item = cls.RUDRAKSHA_DATA.get(key)
            if not item or item["mukhi"] in used_mukhis:
                return
            used_mukhis.add(item["mukhi"])
            rudraksha_list.append({
                "mukhi": item["mukhi"],
                "planet": item["planet"],
                "deity": item["deity"],
                "benefit": item["benefit"],
                "reason": reason,
            })

        # Sort afflicted planets by severity descending
        afflicted_ordered = sorted(
            ((p_name, st) for p_name, st in planet_states.items() if st["is_afflicted"]),
            key=lambda kv: kv[1]["severity"],
            reverse=True,
        )

        for p_name, st in afflicted_ordered:
            if len(rudraksha_list) >= 3:
                break
            if p_name == "Saturn" and heavy_saturn_affliction:
                add_rudraksha(
                    "Saturn_Heavy",
                    f"Recommended for heavy Saturn/Sade Sati karmic pressure ({', '.join(st['reasons'])}).",
                )
            elif p_name in cls.RUDRAKSHA_DATA:
                add_rudraksha(
                    p_name,
                    f"Balances {p_name}, which is {', '.join(st['reasons'])} in your natal chart.",
                )

        if heavy_saturn_affliction and len(rudraksha_list) < 3 and "14 Mukhi" not in used_mukhis:
            add_rudraksha(
                "Saturn_Heavy",
                "Protects the mind and Moon against intense Saturn transit or Sade Sati pressure.",
            )

        if lagna_lord in cls.RUDRAKSHA_DATA and len(rudraksha_list) < 3:
            add_rudraksha(
                lagna_lord,
                f"Aligns your Lagna Lord {lagna_lord} for {asc_sign_name} Ascendant to anchor daily vitality.",
            )

        moon_nak = moon_attrs.get("nakshatra")
        moon_note = f" (Moon in {moon_nak})" if moon_nak else ""
        if moon_lord in cls.RUDRAKSHA_DATA and len(rudraksha_list) < 3:
            add_rudraksha(
                moon_lord,
                f"Harmonizes your natal Moon sign ruler {moon_lord}{moon_note} for emotional steadiness.",
            )

        for fallback_planet in (ninth_lord, fifth_lord, "Jupiter", "Sun"):
            if len(rudraksha_list) >= 2:
                break
            if fallback_planet in cls.RUDRAKSHA_DATA:
                add_rudraksha(
                    fallback_planet,
                    f"Strengthens auspicious {fallback_planet} wisdom and spiritual protection.",
                )

        # 3. Personalized Mantras
        mantras = []
        if afflicted_ordered:
            for p_name, st in afflicted_ordered:
                m_info = cls.MANTRA_DATA.get(p_name)
                if not m_info:
                    continue
                mantras.append({
                    "planet": p_name,
                    "reason": f"{p_name} is {', '.join(st['reasons'])}.",
                    "beej_mantra": m_info["beej_mantra"],
                    "vedic_mantra": m_info["vedic_mantra"],
                    "deity": m_info["deity"],
                    "japa_count": m_info["japa_count"],
                    "best_day": m_info["best_day"],
                })
        else:
            # All planets strong -> top 2 chart rulers
            top_rulers = [
                (primary_planet, f"Primary chart ruler (Lagna/Yogakaraka for {asc_sign_name} Ascendant) to sustain peak alignment."),
                (secondary_planet, f"Key Trikona Dharma ruler ({sec_house}th lord) to nurture ongoing fortune and wisdom."),
            ]
            for p_name, r_reason in top_rulers:
                m_info = cls.MANTRA_DATA.get(p_name)
                if not m_info:
                    continue
                mantras.append({
                    "planet": p_name,
                    "reason": r_reason,
                    "beej_mantra": m_info["beej_mantra"],
                    "vedic_mantra": m_info["vedic_mantra"],
                    "deity": m_info["deity"],
                    "japa_count": m_info["japa_count"],
                    "best_day": m_info["best_day"],
                })

        # 4. Summary
        moon_summary_part = f" with Moon in {moon_nak} ({moon_attrs.get('gana', '')} Gana)".replace(" ( Gana)", "") if moon_nak else ""
        if afflicted_ordered:
            afflicted_names = ", ".join(p for p, _ in afflicted_ordered[:3])
            focus_part = f"Key remedial focus addresses planetary sensitivity in {afflicted_names}."
        else:
            focus_part = "Your planets show strong baseline dignity, so remedies focus on amplifying your top chart rulers."

        summary = (
            f"For {asc_sign_name} Ascendant{moon_summary_part}, your primary gemstone is "
            f"{primary_gemstone['gemstone']} ({primary_gemstone['planet']}) paired with "
            f"{secondary_gemstone['gemstone']} ({secondary_gemstone['planet']}). "
            f"{focus_part}"
        )

        return {
            "ascendant_sign": asc_sign_name,
            "lagna_lord": lagna_lord,
            "gemstones": {
                "primary_gemstone": primary_gemstone,
                "secondary_gemstone": secondary_gemstone,
                "avoid_gemstones": avoid_gemstones,
            },
            "rudraksha": rudraksha_list,
            "mantras": mantras,
            "summary": summary,
        }
