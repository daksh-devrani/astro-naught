import inspect
from datetime import datetime, timezone
from typing import Any

from backend.engine.chakras import ChakraEngine
from backend.engine.dasha import DashaCalculator
from backend.engine.event_synthesizer import EventSynthesizer
from backend.engine.jaimini import JaiminiEngine
from backend.engine.lalkitab import LalKitabEngine
from backend.engine.transits import TransitEngine
from backend.engine.varshphal import VarshphalEngine
from backend.interpretations.kp_text_db import (
    get_cusp_description,
    get_cusp_sublord_reading,
    get_life_query_info,
)
from backend.rules.constants import SIGN_LORDS
from backend.rules.evaluator import RuleEvaluator
from backend.rules.kp_evaluator import KPEvaluator

# Maps IntentRouter life_query_key values to KP_HOUSE_GROUPS query keys
_QUERY_KEY_TO_KP = {
    "marriage": ("marriage", 7),
    "career": ("profession", 10),
    "wealth": ("wealth", 2),
    "health": ("health", 1),
    "foreign_travel": ("foreign_travel", 12),
    "education": ("education", 9),
    "property": ("property", 4),
    "spiritual": ("spiritual_progress", 9),
    "general": ("health", 1),
}

# Fallback Vedic remedies per planet if RemedyEngine module is unavailable
_PLANET_REMEDY_DEFAULTS = {
    "Sun": {
        "gemstone": "Ruby (Manik) only after lagna compatibility review",
        "rudraksha": "1 Mukhi or 12 Mukhi Rudraksha",
        "mantra": "Om Hram Hreem Hraum Sah Suryaya Namah (108x on Sunday sunrise)",
        "charity": "Offer wheat or jaggery on Sundays; offer Surya Arghya in copper vessel.",
    },
    "Moon": {
        "gemstone": "Natural Pearl (Moti) in silver",
        "rudraksha": "2 Mukhi Rudraksha",
        "mantra": "Om Shram Shreem Shraum Sah Chandraya Namah (108x on Mondays)",
        "charity": "Donate rice, milk, or white cloth on Mondays; practice cooling breathwork.",
    },
    "Mars": {
        "gemstone": "Red Coral (Moonga) only if Mars is functional benefic",
        "rudraksha": "3 Mukhi Rudraksha",
        "mantra": "Om Kram Kreem Kraum Sah Bhaumaya Namah (108x on Tuesdays)",
        "charity": "Donate red lentils (masoor dal) on Tuesdays; channel physical vitality mindfully.",
    },
    "Mercury": {
        "gemstone": "Emerald (Panna) in gold or silver",
        "rudraksha": "4 Mukhi Rudraksha",
        "mantra": "Om Bram Breem Braum Sah Budhaya Namah (108x on Wednesdays)",
        "charity": "Feed green leafy greens or donate books/moong dal on Wednesdays.",
    },
    "Jupiter": {
        "gemstone": "Yellow Sapphire (Pukhraj) in gold",
        "rudraksha": "5 Mukhi Rudraksha",
        "mantra": "Om Gram Greem Graum Sah Gurave Namah (108x on Thursdays)",
        "charity": "Donate turmeric, yellow sweets, or support teachers/students on Thursdays.",
    },
    "Venus": {
        "gemstone": "Diamond or White Opal / Zircon",
        "rudraksha": "6 Mukhi Rudraksha",
        "mantra": "Om Dram Dreem Draum Sah Shukraya Namah (108x on Fridays)",
        "charity": "Donate white rice, sandalwood, or fragrance items on Fridays.",
    },
    "Saturn": {
        "gemstone": "Blue Sapphire (Neelam) ONLY after strict trial; Amethyst safer",
        "rudraksha": "7 Mukhi or 14 Mukhi Rudraksha",
        "mantra": "Om Pram Preem Praum Sah Shanaischaraya Namah (108x on Saturdays)",
        "charity": "Donate black sesame, mustard oil, or serve the elderly on Saturdays.",
    },
    "Rahu": {
        "gemstone": "Hessonite (Gomed) only with specialist oversight",
        "rudraksha": "8 Mukhi Rudraksha",
        "mantra": "Om Bhram Bhreem Bhraum Sah Rahave Namah (108x at dusk)",
        "charity": "Feed stray dogs or birds; keep spaces uncluttered and grounded.",
    },
    "Ketu": {
        "gemstone": "Cat's Eye (Lehsunia) only with specialist oversight",
        "rudraksha": "9 Mukhi Rudraksha",
        "mantra": "Om Stram Streem Straum Sah Ketave Namah (108x at dawn)",
        "charity": "Practice silent meditation, donate blankets, and serve spiritual causes.",
    },
}


def resolve_ascendant_lord(asc_data: dict[str, Any] | None, fallback: str = "Unknown") -> str:
    """Resolves the Ascendant sign ruler from ascendant dict or `SIGN_LORDS`."""
    asc = asc_data or {}
    if asc.get("lord"):
        return asc["lord"]
    sign_num = asc.get("sign_number")
    if isinstance(sign_num, int) and sign_num in SIGN_LORDS:
        return SIGN_LORDS[sign_num]
    return fallback


def make_specialist_report(
    agent_id: str,
    name: str,
    role: str,
    focus: str,
    verdict: str,
    key_findings: list[str],
    confidence: str,
) -> dict[str, Any]:
    """Builds the standardized 7-field specialist report dictionary."""
    return {
        "agent_id": agent_id,
        "name": name,
        "role": role,
        "focus": focus,
        "verdict": verdict,
        "key_findings": key_findings,
        "confidence": confidence,
    }


def get_kp_cusp_data(chart_data: dict, house: int) -> dict[str, Any]:
    """Looks up KP cusp data safely across both int and str dictionary keys."""
    cusps = chart_data.get("kp_cusps", {})
    return cusps.get(house, cusps.get(str(house), {})) or {}


def resolve_kp_cusp_promise(
    kp_eval: KPEvaluator,
    chart_data: dict,
    house: int,
    intent_info: dict[str, Any],
) -> dict[str, Any]:
    """
    Computes exact KP cusp promise (`is_promised` bool) and interpretation text
    for a target house without ever hardcoding favorability.
    """
    cusp_data = get_kp_cusp_data(chart_data, house)
    sub_lord = cusp_data.get("sub_lord", "Unknown")
    star_lord = cusp_data.get("star_lord", "Unknown")
    promise = kp_eval.analyze_cusp_promise(house)
    house_promise = kp_eval.get_house_promise(house)
    sigs = kp_eval.get_significators(house)

    analyses = promise.get("analyses", {}) or {}
    life_key = intent_info.get("life_query_key", "general")
    kp_query_key, _ = _QUERY_KEY_TO_KP.get(life_key, ("health", house))
    target_houses = intent_info.get("target_houses", [house])

    if kp_query_key in analyses:
        selected = analyses[kp_query_key]
        is_promised = bool(selected.get("is_promised", False))
        strength = selected.get("strength", "moderate" if is_promised else "denied")
        fav_conn = selected.get("favorable_connections", [])
        unfav_conn = selected.get("unfavorable_connections", [])
    elif analyses:
        # Take the first matching cusp analysis when the cusp covers another query
        first_analysis = next(iter(analyses.values()))
        is_promised = bool(first_analysis.get("is_promised", False))
        strength = first_analysis.get("strength", "moderate" if is_promised else "denied")
        fav_conn = first_analysis.get("favorable_connections", [])
        unfav_conn = first_analysis.get("unfavorable_connections", [])
    else:
        sub_houses = promise.get("sub_lord_signifies_houses", [])
        fav_conn = [h for h in sub_houses if h in target_houses or h == house]
        unfav_conn = [h for h in sub_houses if h in (6, 8, 12) and h not in target_houses]
        is_promised = len(fav_conn) >= len(unfav_conn) and len(fav_conn) > 0
        if not sub_houses:
            is_promised = house_promise.get("overall_promise") in ("strong", "moderate")
        strength = house_promise.get("overall_promise", "moderate" if is_promised else "weak")

    reading = get_cusp_sublord_reading(house, is_favorable=is_promised)
    description = get_cusp_description(house)

    return {
        "house": house,
        "sub_lord": sub_lord,
        "star_lord": star_lord,
        "is_promised": is_promised,
        "strength": strength,
        "favorable_connections": fav_conn,
        "unfavorable_connections": unfav_conn,
        "sub_lord_signifies": promise.get("sub_lord_signifies_houses", []),
        "significators": sigs,
        "reading": reading,
        "description": description,
        "overall_house_promise": house_promise.get("overall_promise", "moderate"),
    }


def analyze_sade_sati_safe(
    natal_chart: dict,
    transit_saturn_deg: float,
    transit_date: datetime | None = None,
) -> dict[str, Any]:
    """
    Calls `SadeSatiTracker.analyze(natal_chart, transit_saturn_deg, transit_date)`
    when available, with deterministic RuleEvaluator fallback if not yet present.
    """
    transit_dt = transit_date or datetime.now(timezone.utc).replace(tzinfo=None)
    try:
        from backend.engine.sade_sati import SadeSatiTracker

        sig = inspect.signature(SadeSatiTracker.analyze)
        if len(sig.parameters) >= 3:
            res = SadeSatiTracker.analyze(natal_chart, transit_saturn_deg, transit_dt)
        else:
            res = SadeSatiTracker.analyze(natal_chart, transit_saturn_deg)
        if isinstance(res, dict):
            return res
    except ImportError:
        pass
    except Exception:
        pass

    saturn_sign = int(transit_saturn_deg // 30) + 1
    fallback = RuleEvaluator(natal_chart).evaluate_sade_sati(saturn_sign)
    return {
        "is_active": fallback.get("is_active", False),
        "phase": fallback.get("phase") or "Not Active",
        "moon_sign": fallback.get("moon_sign"),
        "transit_saturn_sign": saturn_sign,
        "description": fallback.get("description", "Sade Sati evaluation complete."),
    }


def generate_remedies_safe(chart_data: dict) -> dict[str, Any]:
    """
    Calls `RemedyEngine.generate_remedies(chart_data)` when available,
    falling back cleanly to ChakraEngine + LalKitab + planetary defaults.
    """
    try:
        from backend.engine.remedies import RemedyEngine

        res = RemedyEngine.generate_remedies(chart_data)
        if isinstance(res, dict) and res:
            return res
    except ImportError:
        pass
    except Exception:
        pass

    planets = chart_data.get("planets", {})
    afflicted = [
        p_name
        for p_name, p_data in planets.items()
        if p_name in _PLANET_REMEDY_DEFAULTS
        and (
            p_data.get("is_debilitated")
            or p_data.get("is_combust")
            or p_data.get("house_vedic") in (6, 8, 12)
        )
    ]
    if not afflicted:
        asc_lord = resolve_ascendant_lord(chart_data.get("ascendant"), fallback="Jupiter")
        afflicted = [asc_lord if asc_lord in _PLANET_REMEDY_DEFAULTS else "Jupiter"]

    remedy_list = []
    for planet in afflicted[:3]:
        defaults = _PLANET_REMEDY_DEFAULTS[planet]
        remedy_list.append(
            {
                "planet": planet,
                "gemstone": defaults["gemstone"],
                "rudraksha": defaults["rudraksha"],
                "mantra": defaults["mantra"],
                "charity": defaults["charity"],
            }
        )

    return {
        "focus_planets": afflicted[:3],
        "remedies": remedy_list,
        "chakras": ChakraEngine.get_chakra_alignment(planets),
        "lal_kitab": LalKitabEngine(chart_data).get_remedies(),
    }


class ParashariAgent:
    """Classical Vedic & Jaimini specialist examining Lagna, Yogas, Doshas, Karakas, and D9."""

    agent_id = "parashari"
    name = "Parashari Jyotish Acharya"
    role = "Classical Vedic & Jaimini Synthesis"
    focus = "Lagna, Moon Nakshatra, Yogas, Doshas (Manglik/Kaal Sarp), Atmakaraka/Darakaraka & D9 Navamsa"

    def analyze(
        self,
        chart_data: dict,
        intent_info: dict[str, Any],
        dasha_results: dict | None = None,
    ) -> dict[str, Any]:
        rule_eval = RuleEvaluator(chart_data)
        asc = chart_data.get("ascendant", {})
        moon = chart_data.get("planets", {}).get("Moon", {})
        moon_attrs = chart_data.get("moon_attributes", {})

        lagna_sign = asc.get("sign", "Unknown")
        lagna_lord = resolve_ascendant_lord(asc, fallback="Unknown")
        moon_sign = moon.get("sign", "Unknown")
        moon_house = moon.get("house_vedic", moon.get("house", 1))
        moon_nak = moon_attrs.get("nakshatra") or moon.get("nakshatra", "Unknown")
        moon_pada = moon_attrs.get("pada") or moon.get("pada", 1)

        findings = [
            f"Lagna in {lagna_sign} (Lord: {lagna_lord}); natal Moon in {moon_sign} (House {moon_house}), {moon_nak} Nakshatra Pada {moon_pada}.",
        ]

        # Yogas & Doshas
        basic_yogas = rule_eval.evaluate_yogas()
        advanced = rule_eval.evaluate_all_advanced()

        active_yoga_names = []
        for y in basic_yogas:
            if isinstance(y, dict) and y.get("name"):
                active_yoga_names.append(y["name"])
        for cat in (
            "panch_mahapurusha",
            "dhana_yogas",
            "raja_yogas",
            "viparita_raja_yogas",
            "neecha_bhanga",
            "sun_yogas",
            "moon_yogas",
            "amala_yoga",
        ):
            for y in advanced.get(cat, []) or []:
                if isinstance(y, dict) and y.get("name"):
                    active_yoga_names.append(y["name"])

        unique_yogas = list(dict.fromkeys(active_yoga_names))
        if unique_yogas:
            findings.append(f"Active Classical Yogas: {', '.join(unique_yogas[:5])}.")
        else:
            findings.append("No major Raja/Mahapurusha yoga flags; results rely cleanly on house-lord strength and Dasha activation.")

        manglik = advanced.get("manglik_dosha", {})
        kaal_sarp = advanced.get("kaal_sarp_dosha", {})
        dosha_notes = []
        if manglik.get("is_manglik"):
            mitigated = " (mitigated)" if manglik.get("is_cancelled") else ""
            dosha_notes.append(f"Manglik Dosha: {manglik.get('severity', 'Active')}{mitigated}")
        else:
            dosha_notes.append("Manglik Dosha: None")
        if kaal_sarp.get("is_present"):
            dosha_notes.append(f"Kaal Sarp: {kaal_sarp.get('type', 'Present')}")
        else:
            dosha_notes.append("Kaal Sarp: Absent")
        findings.append("; ".join(dosha_notes) + ".")

        # Jaimini Chara Karakas
        karakas = JaiminiEngine.calculate_chara_karakas(chart_data.get("planets", {}))
        ak_info = karakas.get("Atmakaraka (AK) - The Soul Planet", {})
        dk_info = karakas.get("Darakaraka (DK) - Spouse & Partnerships", {})
        if ak_info or dk_info:
            findings.append(
                f"Jaimini Karakas: Atmakaraka (soul) is {ak_info.get('planet', 'Unknown')} ({ak_info.get('degree', 0)}°); "
                f"Darakaraka (partnership) is {dk_info.get('planet', 'Unknown')} ({dk_info.get('degree', 0)}°)."
            )

        # Primary intent planet dignity
        for p_name in intent_info.get("primary_planets", [])[:2]:
            p_data = chart_data.get("planets", {}).get(p_name)
            if p_data:
                dig = rule_eval.get_planet_dignity(p_name)
                findings.append(
                    f"Domain Planet {p_name}: {dig.get('dignity', 'Neutral')} in {p_data.get('sign', 'Unknown')} "
                    f"(House {p_data.get('house_vedic', p_data.get('house', 1))}, D9 {p_data.get('d9_sign', 'Unknown')})."
                )

        # EventSynthesizer domain & D9 Navamsa evaluation
        synth = EventSynthesizer(chart_data, advanced, dasha_results or {})
        d9_eval = synth.evaluate_d9_fruit()
        intent = intent_info.get("intent", "GENERAL_TRANSIT_TIMING")
        domain_map = {
            "MARRIAGE_LOVE": synth.evaluate_marriage,
            "CAREER_JOB": synth.evaluate_career,
            "FINANCE_WEALTH": synth.evaluate_wealth,
        }
        domain_eval = domain_map[intent]() if intent in domain_map else d9_eval
        d9_reasons = " ".join(d9_eval.get("reasoning", []))
        findings.append(
            f"Navamsa (D9) Fruit: {d9_eval.get('kp_verdict', 'STABLE')}. "
            f"{d9_reasons or 'Internal D9 foundation remains balanced.'}"
        )

        conf_score = float(domain_eval.get("confidence_score", 0.6))
        if conf_score >= 0.8 or len(unique_yogas) >= 2:
            confidence = "High"
        elif conf_score >= 0.55:
            confidence = "Moderate"
        else:
            confidence = "Guarded"

        verdict = (
            f"{domain_eval.get('topic', 'Chart Foundation')}: {domain_eval.get('kp_verdict', 'STABLE')} "
            f"with D9 Navamsa {d9_eval.get('kp_verdict', 'STABLE')} support under {lagna_sign} Lagna."
        )
        return make_specialist_report(
            self.agent_id, self.name, self.role, self.focus, verdict, findings, confidence
        )


class KPEngineerAgent:
    """KP specialist inspecting Cuspal Sub-Lords, L1-L4 Significators, Promise, and Ruling Planets."""

    agent_id = "kp_engineer"
    name = "KP Sub-Lord Engineer"
    role = "Krishnamurti Paddhati Cusp & Significator Analyst"
    focus = "Cuspal Sub-Lords, 4-Fold Significators (L1-L4), Promise Verification & Ruling Planets"

    def analyze(
        self,
        chart_data: dict,
        intent_info: dict[str, Any],
        dasha_results: dict | None = None,
        kp_results: dict | None = None,
    ) -> dict[str, Any]:
        kp_eval = KPEvaluator(chart_data)
        target_houses = intent_info.get("target_houses", [1, 10])
        life_key = intent_info.get("life_query_key", "general")
        kp_query_key, default_cusp = _QUERY_KEY_TO_KP.get(life_key, ("health", target_houses[0]))

        # Choose primary cusp most relevant to the query
        primary_house = default_cusp if default_cusp in target_houses else target_houses[0]
        inspected_houses = [primary_house] + [h for h in target_houses if h != primary_house][:2]

        findings = []
        promised_flags = []
        primary_promise_info = None

        for h in inspected_houses:
            c_res = resolve_kp_cusp_promise(kp_eval, chart_data, h, intent_info)
            if primary_promise_info is None:
                primary_promise_info = c_res
            promised_flags.append(c_res["is_promised"])

            sigs = c_res["significators"]
            l_summary = (
                f"L1:{sigs.get('L1', [])}, L2:{sigs.get('L2', [])}, "
                f"L3:{sigs.get('L3', [])}, L4:{sigs.get('L4', [])}"
            )
            status_label = "PROMISED" if c_res["is_promised"] else "CHALLENGED/DELAYED"
            findings.append(
                f"Cusp {h} Sub-Lord is {c_res['sub_lord']} (signifies houses {c_res['sub_lord_signifies'] or 'none'}); "
                f"status={status_label} ({c_res['strength']}). 4-Fold Significators -> {l_summary}."
            )

        # Ruling planets and timing trigger overlap
        rps = (kp_results or {}).get("ruling_planets") or kp_eval.get_ruling_planets()
        filtered = kp_eval.filter_significators_by_ruling_planets(primary_house)
        timing_planets = filtered.get("timing_planets", [])
        findings.append(
            f"Ruling Planets: {', '.join(rps.get('unique_ruling_planets', []))} "
            f"(Day Lord: {rps.get('day_lord', 'Unknown')}, Moon Star: {rps.get('moon_star_lord', 'Unknown')}). "
            f"House {primary_house} RP-aligned timing triggers: {timing_planets or ['None direct']}."
        )

        # Dasha-KP alignment check
        if dasha_results:
            d_timing = kp_eval.analyze_dasha_timing(primary_house, dasha_results).get("dasha_analysis")
            if d_timing:
                findings.append(d_timing.get("description", ""))

        life_info = get_life_query_info(kp_query_key)
        if primary_promise_info:
            findings.append(
                f"KP Rule Note ({life_info.get('title', 'Domain')}): {primary_promise_info['reading']}"
            )

        promised_count = sum(1 for flag in promised_flags if flag)
        if primary_promise_info and primary_promise_info["is_promised"] and timing_planets:
            confidence = "High"
        elif promised_count >= 1:
            confidence = "Moderate"
        else:
            confidence = "Guarded"

        primary_promised = primary_promise_info["is_promised"] if primary_promise_info else False
        primary_sub = primary_promise_info["sub_lord"] if primary_promise_info else "Unknown"
        verdict = (
            f"House {primary_house} Cusp Sub-Lord ({primary_sub}) "
            f"{'PROMISES' if primary_promised else 'RESTRICTS / DELAYS'} {life_info.get('title', 'the inquiry')}; "
            f"active RP triggers: {', '.join(timing_planets) if timing_planets else 'requires patience for transit alignment'}."
        )
        return make_specialist_report(
            self.agent_id, self.name, self.role, self.focus, verdict, findings, confidence
        )


class ChronosTimingAgent:
    """Timing specialist inspecting Vimshottari Dasha, Dasha significators, Transits, Sade Sati & Varshphal."""

    agent_id = "chronos_timing"
    name = "Chronos Timing & Transit Oracle"
    role = "Vimshottari Dasha, Gochar Transits, Sade Sati & Varshphal Specialist"
    focus = "Mahadasha/Antardasha/Pratyantara, Dasha Significators, Planetary Transits, Sade Sati & Annual Muntha"

    def analyze(
        self,
        chart_data: dict,
        intent_info: dict[str, Any],
        dasha_results: dict,
        transit_chart: dict,
        dasha_calc: DashaCalculator | None = None,
        birth_year: int | None = None,
    ) -> dict[str, Any]:
        target_houses = intent_info.get("target_houses", [1, 10])
        md = dasha_results.get("current_mahadasha", "Unknown")
        md_end = dasha_results.get("mahadasha_end", "Unknown")
        ad = dasha_results.get("current_antardasha", "Unknown")
        ad_end = dasha_results.get("antardasha_end", "Unknown")
        pd = dasha_results.get("current_pratyantara", "Unknown")
        pd_end = dasha_results.get("pratyantara_end", "Unknown")

        findings = [
            f"Vimshottari Cycle: {md} Mahadasha (ends {md_end}) -> {ad} Antardasha (ends {ad_end}) -> {pd} Pratyantara (ends {pd_end})."
        ]

        aligned_lords = []
        if dasha_calc is not None:
            sig_check = dasha_calc.is_dasha_lord_significator(
                chart_data.get("kp_significators", {}),
                check_houses=target_houses,
            )
            alignment = sig_check.get("house_alignment", {})
            for p_key in ("mahadasha", "antardasha", "pratyantara"):
                p_info = sig_check.get(p_key, {})
                align_info = alignment.get(p_key, {})
                lord_name = p_info.get("lord")
                if align_info.get("aligned") and lord_name:
                    aligned_lords.append(f"{lord_name} ({p_key}, houses {align_info.get('matching_houses', [])})")
            if aligned_lords:
                findings.append(f"Dasha-House Activation: Active significator lords -> {', '.join(aligned_lords)}.")
            else:
                findings.append(
                    f"Dasha-House Activation: Current MD/AD lords ({md}/{ad}) do not directly signify target houses {target_houses}; transits act as the primary catalyst."
                )

        # TransitEngine analysis (supports both daily insights and upgraded 9-planet method)
        transit_planets = transit_chart.get("planets", {})
        transit_engine = TransitEngine(chart_data, transit_planets)
        all_transits_fn = getattr(transit_engine, "generate_all_planet_transits", None)
        if callable(all_transits_fn):
            all_transits = all_transits_fn()
            key_transits = []
            for tr in all_transits:
                if isinstance(tr, dict) and tr.get("planet") in ("Jupiter", "Saturn", "Rahu", "Mars", "Moon"):
                    retro = " [R]" if tr.get("is_retrograde") else ""
                    aspects = f" ({', '.join(tr['natal_aspects'][:2])})" if tr.get("natal_aspects") else ""
                    key_transits.append(
                        f"{tr.get('planet', '?')}{retro} in {tr.get('sign', '?')} "
                        f"(House {tr.get('natal_house', tr.get('house', '?'))}){aspects}"
                    )
            if key_transits:
                findings.append(f"Gochar Transits: {'; '.join(key_transits[:4])}.")
        else:
            daily_insights = transit_engine.generate_daily_insights()
            for item in daily_insights[:3]:
                findings.append(f"Transit {item.get('planet', '')}: {item.get('insight', '')}")

        # Sade Sati Tracker
        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        saturn_deg = transit_planets.get("Saturn", {}).get("absolute_degree", 0.0)
        sade_sati = analyze_sade_sati_safe(chart_data, saturn_deg, now_utc)
        is_ss_active = bool(sade_sati.get("is_active") or sade_sati.get("in_sade_sati"))
        ss_label = sade_sati.get("status_label") or sade_sati.get("phase") or "Clear"
        ss_summary = sade_sati.get("summary") or sade_sati.get("description") or ""
        findings.append(
            f"Sade Sati Status: {ss_label if is_ss_active else 'Not Active'}. {ss_summary}".strip()
        )

        # Varshphal Solar Return (Muntha)
        now_year = now_utc.year
        b_year = birth_year or chart_data.get("personal_info", {}).get("year", now_year - 25)
        varshphal = VarshphalEngine.generate_yearly_report(chart_data, now_year, b_year)
        findings.append(
            f"Varshphal ({now_year}): Muntha in {varshphal.get('muntha_sign', 'Unknown')} "
            f"(House {varshphal.get('muntha_house', '?')}) — {varshphal.get('yearly_theme', '')}"
        )

        if len(aligned_lords) >= 2:
            confidence = "High"
        elif aligned_lords or not is_ss_active:
            confidence = "Moderate"
        else:
            confidence = "Guarded"

        verdict = (
            f"Operating under {md}-{ad}-{pd} Dasha; next Sub-Period inflection arrives ~{ad_end}. "
            f"{'Target houses are directly activated by Dasha lords.' if aligned_lords else 'Rely on Jupiter/Moon transit windows until the next sub-period.'}"
        )
        return make_specialist_report(
            self.agent_id, self.name, self.role, self.focus, verdict, findings, confidence
        )


class RemedyCounselorAgent:
    """Remedy specialist integrating Lal Kitab, RemedyEngine, Gemstones/Rudraksha, Mantras & Chakras."""

    agent_id = "remedy_counselor"
    name = "Vedic Remedy & Chakra Counselor"
    role = "Lal Kitab, Gemstones/Rudraksha, Beej Mantra & Chakra Alignment Guide"
    focus = "Actionable Karmic Remedies, Afflicted Planet Balancing & Energetic Alignment"

    def analyze(
        self,
        chart_data: dict,
        intent_info: dict[str, Any],
        dasha_results: dict | None = None,
    ) -> dict[str, Any]:
        findings = []

        # 1. Lal Kitab house-based remedies
        lk_remedies = LalKitabEngine(chart_data).get_remedies()
        if lk_remedies:
            lk_samples = [r.get("lal_kitab_remedy", "") for r in lk_remedies[:2] if isinstance(r, dict)]
            if lk_samples:
                findings.append(f"Lal Kitab Remedies: {' | '.join(lk_samples)}")

        # 2. RemedyEngine (Gemstones, Rudraksha, Beej Mantras)
        remedy_pack = generate_remedies_safe(chart_data)
        gem_data = remedy_pack.get("gemstones")
        if isinstance(gem_data, dict):
            pg = gem_data.get("primary_gemstone", {})
            sg = gem_data.get("secondary_gemstone", {})
            if pg:
                weight = str(pg.get("weight_ratti", "")).strip()
                weight_label = weight if "ratti" in weight.lower() else f"{weight} Ratti"
                findings.append(
                    f"Primary Gemstone: {pg.get('gemstone', '')} ({pg.get('planet', '')}, "
                    f"{weight_label} in {pg.get('metal', '')}, {pg.get('wearing_day', '')}) — {pg.get('reason', '')}"
                )
            if sg:
                findings.append(
                    f"Secondary Gemstone: {sg.get('gemstone', '')} ({sg.get('planet', '')}) — {sg.get('reason', '')}"
                )
        rudraksha_items = remedy_pack.get("rudraksha", [])
        if isinstance(rudraksha_items, list) and rudraksha_items:
            rud_labels = [
                f"{r.get('mukhi', '')} ({r.get('planet', '')}: {r.get('benefit', '')})"
                for r in rudraksha_items[:2]
                if isinstance(r, dict)
            ]
            if rud_labels:
                findings.append(f"Rudraksha Guidance: {'; '.join(rud_labels)}.")

        mantra_items = remedy_pack.get("mantras", [])
        if isinstance(mantra_items, list) and mantra_items:
            m0 = mantra_items[0]
            if isinstance(m0, dict):
                findings.append(
                    f"Primary Beej Mantra ({m0.get('planet', '')}, {m0.get('best_day', '')}): "
                    f"'{m0.get('beej_mantra', m0.get('vedic_mantra', ''))}' ({m0.get('japa_count', 108)}x) — {m0.get('reason', '')}"
                )

        # Fallback list layout if RemedyEngine unavailable
        remedy_items = remedy_pack.get("remedies") or []
        if isinstance(remedy_items, list) and remedy_items and not isinstance(gem_data, dict):
            first_rem = remedy_items[0]
            if isinstance(first_rem, dict):
                findings.append(
                    f"Targeted Remedy ({first_rem.get('planet', 'Primary')}): "
                    f"Gemstone: {first_rem.get('gemstone', '')}; Rudraksha: {first_rem.get('rudraksha', '')}; "
                    f"Mantra: {first_rem.get('mantra', '')}; Charity: {first_rem.get('charity', '')}."
                )

        # Always tailor a Beej Mantra / weekday practice for the active Dasha or primary domain planet
        active_planet = (dasha_results or {}).get("current_antardasha") or (
            intent_info.get("primary_planets", ["Jupiter"])[0]
        )
        covered_mantra_planet = (
            mantra_items[0].get("planet")
            if isinstance(mantra_items, list) and mantra_items and isinstance(mantra_items[0], dict)
            else None
        )
        if active_planet in _PLANET_REMEDY_DEFAULTS:
            p_def = _PLANET_REMEDY_DEFAULTS[active_planet]
            if covered_mantra_planet == active_planet:
                findings.append(f"Active Cycle Charity ({active_planet}): {p_def['charity']}")
            else:
                findings.append(
                    f"Active Cycle Alignment ({active_planet}): Chant '{p_def['mantra']}', consider {p_def['rudraksha']}, and practice: {p_def['charity']}"
                )

        # 3. Chakra Alignment
        chakras = ChakraEngine.get_chakra_alignment(chart_data.get("planets", {}))
        blocked = chakras.get("blocked_chakras", [])
        strong = chakras.get("strong_chakras", [])
        if blocked:
            b0 = blocked[0]
            findings.append(
                f"Chakra Balancing ({b0.get('planet', '')} -> {b0.get('blocked_chakra', 'Energy Center')}): "
                f"Practice {b0.get('remedy_yoga', 'mindful yoga')} with seed mantra '{b0.get('seed_mantra', 'OM')}' "
                f"to restore {b0.get('focus_area', 'balance')}."
            )
        elif strong:
            s_names = ", ".join(s.get("strong_chakra", "") for s in strong[:2] if s.get("strong_chakra"))
            findings.append(f"Chakra Strengths: {s_names} are naturally supportive—lean on these for grounding.")

        confidence = "High" if (lk_remedies or blocked) else "Moderate"
        verdict = (
            f"Harmonize {active_planet} and subtle-body alignment through consistent mantra, charitable service, "
            f"and targeted Lal Kitab / Chakra discipline rather than reactive changes."
        )
        return make_specialist_report(
            self.agent_id, self.name, self.role, self.focus, verdict, findings, confidence
        )
