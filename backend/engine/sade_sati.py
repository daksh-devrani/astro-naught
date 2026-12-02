from datetime import datetime
from backend.rules.constants import SIGN_NAMES


class SadeSatiTracker:
    """
    Deterministic Sade Sati & Saturn Dhaiya (Kantaka / Ashtama Shani) Tracker.
    Computes exact phase, transit progress across the 90-degree Sade Sati arc,
    estimated remaining duration, warnings, and actionable remedies.
    """

    DAYS_PER_SIGN = 913.0
    TOTAL_SADE_SATI_DAYS = 2739.0

    _SIGN_NUM_BY_NAME = {name.lower(): num for num, name in SIGN_NAMES.items()}

    @classmethod
    def _resolve_moon_sign(cls, natal_chart: dict) -> int | None:
        planets = natal_chart.get("planets", {}) if isinstance(natal_chart, dict) else {}
        moon = planets.get("Moon", {})
        if not isinstance(moon, dict):
            return None

        sign_num = moon.get("sign_number")
        if isinstance(sign_num, int) and 1 <= sign_num <= 12:
            return sign_num

        abs_deg = moon.get("absolute_degree", moon.get("degree"))
        if abs_deg is not None:
            return int((float(abs_deg) % 360.0) // 30.0) + 1

        sign_name = moon.get("sign")
        if isinstance(sign_name, str):
            return cls._SIGN_NUM_BY_NAME.get(sign_name.strip().lower())

        return None

    @classmethod
    def analyze(cls, natal_chart: dict, transit_saturn_deg: float, transit_date: datetime = None) -> dict:
        """
        Analyzes transit Saturn relative to Natal Moon sign and computes Sade Sati / Dhaiya details.
        """
        ref_date = transit_date or datetime.utcnow()
        norm_saturn_deg = float(transit_saturn_deg) % 360.0
        saturn_sign = int(norm_saturn_deg // 30.0) + 1
        deg_in_sign = norm_saturn_deg % 30.0
        saturn_sign_name = SIGN_NAMES.get(saturn_sign, f"Sign {saturn_sign}")

        moon_sign = cls._resolve_moon_sign(natal_chart)
        phase_progress_percent = round((deg_in_sign / 30.0) * 100.0, 1)

        if moon_sign is None:
            return {
                "is_active": False,
                "is_sade_sati": False,
                "is_dhaiya": False,
                "phase": None,
                "phase_number": None,
                "status_label": "Unavailable — Natal Moon sign missing",
                "natal_moon_sign": None,
                "natal_moon_sign_name": "Unknown",
                "transit_saturn_sign": saturn_sign,
                "transit_saturn_sign_name": saturn_sign_name,
                "saturn_degree_in_sign": round(deg_in_sign, 2),
                "relative_house_from_moon": None,
                "phase_progress_percent": phase_progress_percent,
                "overall_progress_percent": 0.0,
                "estimated_days_remaining_in_phase": 0,
                "estimated_days_remaining_total": 0,
                "transit_date": ref_date.strftime("%Y-%m-%d"),
                "daily_survival_actions": [],
                "warnings": [],
                "remedies": [],
                "summary": "Unable to evaluate Sade Sati because natal Moon sign could not be determined."
            }

        moon_sign_name = SIGN_NAMES.get(moon_sign, f"Sign {moon_sign}")
        diff = (saturn_sign - moon_sign) % 12
        relative_house = diff + 1  # 1..12 from Moon

        remaining_in_sign_ratio = max(0.0, (30.0 - deg_in_sign) / 30.0)
        days_remaining_in_phase = max(0, round(remaining_in_sign_ratio * cls.DAYS_PER_SIGN))

        is_sade_sati = diff in (11, 0, 1)
        is_dhaiya = diff in (3, 7)
        is_active = is_sade_sati or is_dhaiya

        phase = None
        phase_number = None
        overall_progress_percent = 0.0
        days_remaining_total = 0

        if diff == 11:
            phase = "Phase 1 — Rising (12th from Moon)"
            phase_number = 1
            status_label = "Sade Sati Phase 1 — Rising (12th from Moon)"
            overall_progress_percent = round((deg_in_sign / 90.0) * 100.0, 1)
            days_remaining_total = max(0, round(((90.0 - deg_in_sign) / 90.0) * cls.TOTAL_SADE_SATI_DAYS))
            daily_survival_actions = [
                "Audit recurring expenses and avoid impulsive luxury spending or unhedged loans.",
                "Establish a strict sleep schedule to protect mental clarity and emotional reserves.",
                "Commit to quiet preparation and long-term skill building rather than seeking quick applause.",
                "Journal anxieties before bed to clear subconscious clutter."
            ]
            warnings = [
                "Unexpected expenditures, hidden obligations, or restless sleep may surface.",
                "Avoid speculative shortcuts or breaking ethical commitments under pressure."
            ]
            remedies = [
                "Chant 'Om Sham Shanicharaya Namah' 108 times on Saturday evenings.",
                "Light a sesame oil lamp (til oil diya) on Saturdays and practice charitable giving to laborers or elderly people.",
                "Recite Hanuman Chalisa regularly to strengthen mental steadiness."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is in the 12th sign from your natal Moon in "
                f"{moon_sign_name}, activating Sade Sati Phase 1 (Rising). Focus on discipline, financial prudence, and karmic restructuring."
            )
        elif diff == 0:
            phase = "Phase 2 — Peak (Over Moon)"
            phase_number = 2
            status_label = "Sade Sati Phase 2 — Peak (Over Moon)"
            overall_progress_percent = round(((30.0 + deg_in_sign) / 90.0) * 100.0, 1)
            days_remaining_total = max(0, round(((60.0 - deg_in_sign) / 90.0) * cls.TOTAL_SADE_SATI_DAYS))
            daily_survival_actions = [
                "Break large life obligations into steady, non-negotiable daily checklists.",
                "Protect your nervous system with grounding breathwork, walking, and reduced emotional reactivity.",
                "Lean on patience and mature mentors rather than isolating yourself when pressure rises.",
                "Take full ownership of core health and career duties without overpromising."
            ]
            warnings = [
                "Peak emotional heaviness, self-doubt, or heightened responsibility around home and identity.",
                "Avoid making irreversible decisions out of temporary burnout or frustration."
            ]
            remedies = [
                "Recite Hanuman Chalisa daily or on Tuesdays and Saturdays for courage and resilience.",
                "Donate black sesame seeds, mustard oil, or warm meals to those in need on Saturdays.",
                "Maintain humility and consistency in work—Saturn rewards sincere perseverance above all."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is transiting directly over your natal Moon in "
                f"{moon_sign_name}, marking Sade Sati Phase 2 (Peak). This core maturation phase tests emotional resilience and rewards steady endurance."
            )
        elif diff == 1:
            phase = "Phase 3 — Setting (2nd from Moon)"
            phase_number = 3
            status_label = "Sade Sati Phase 3 — Setting (2nd from Moon)"
            overall_progress_percent = round(((60.0 + deg_in_sign) / 90.0) * 100.0, 1)
            days_remaining_total = days_remaining_in_phase
            daily_survival_actions = [
                "Speak carefully and thoughtfully in family and financial negotiations.",
                "Consolidate savings, clear residual debts, and formalize long-term budgets.",
                "Document lessons learned over the past 5+ years to lock in lasting maturity."
            ]
            warnings = [
                "Friction over family finances, harsh speech, or delayed payouts if discipline slips.",
                "Avoid reckless financial guarantees while wrapping up this cycle."
            ]
            remedies = [
                "Serve elders and speak truthfully with gentleness to harmonize 2nd-house Saturn.",
                "Offer sesame oil or feed crows/birds on Saturday mornings.",
                "Continue Saturday Saturn mantra japa until Saturn exits this sign."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is in the 2nd sign from your natal Moon in "
                f"{moon_sign_name}, marking Sade Sati Phase 3 (Setting). Pressure shifts toward stabilizing finances, speech, and family foundations."
            )
        elif diff == 3:
            phase = "Kantaka Shani (4th Dhaiya)"
            status_label = "Kantaka Shani (4th Dhaiya)"
            days_remaining_total = days_remaining_in_phase
            daily_survival_actions = [
                "Maintain steady routines at home and handle property or vehicle upkeep proactively.",
                "Separate career demands from domestic peace so work stress doesn't spill into family life.",
                "Prioritize rest and heart/chest-area physical care."
            ]
            warnings = [
                "Increased domestic duties, relocation pressure, or friction around home and comfort.",
                "Guard against emotional rigidity with close family members."
            ]
            remedies = [
                "Light a lamp under a Peepal tree on Saturday evenings or practice quiet meditation at home.",
                "Practice gratitude toward parents/mentors and perform steady Saturday charity."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is 4th from your natal Moon in "
                f"{moon_sign_name} (Kantaka Shani / 4th Dhaiya). Expect structured responsibilities around home, property, and emotional grounding."
            )
        elif diff == 7:
            phase = "Ashtama Shani (8th Dhaiya)"
            status_label = "Ashtama Shani (8th Dhaiya)"
            days_remaining_total = days_remaining_in_phase
            daily_survival_actions = [
                "Practice defensive risk management in finances, contracts, and travel.",
                "Follow strict health checkups, hydration, and stress-reduction habits.",
                "Focus on deep research, behind-the-scenes restructuring, and debt reduction."
            ]
            warnings = [
                "Sudden delays, bureaucratic hurdles, or vulnerability to hidden liabilities if details are rushed.",
                "Avoid ego battles and high-leverage speculation during this 2.5-year test."
            ]
            remedies = [
                "Chant Maha Mrityunjaya Mantra or Hanuman Chalisa regularly for steadiness and protection.",
                "Practice selfless service on Saturdays and honor all regulatory and tax commitments."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is 8th from your natal Moon in "
                f"{moon_sign_name} (Ashtama Shani / 8th Dhaiya). Deep transformation calls for patience, transparency, and conservative risk control."
            )
        else:
            status_label = "Clear — No Active Sade Sati or Dhaiya"
            days_remaining_in_phase = 0
            days_remaining_total = 0
            daily_survival_actions = [
                "Leverage this unburdened window to build consistent long-term habits and career momentum.",
                "Save and invest steadily while Saturn transits outside your primary Moon testing zones."
            ]
            warnings = []
            remedies = [
                "Maintain Saturday discipline and mindful service to stay aligned with Saturn's constructive flow."
            ]
            summary = (
                f"Transit Saturn in {saturn_sign_name} ({deg_in_sign:.1f}°) is {relative_house} houses from your natal Moon in "
                f"{moon_sign_name}. Neither Sade Sati nor Saturn Dhaiya is active right now."
            )

        return {
            "is_active": is_active,
            "is_sade_sati": is_sade_sati,
            "is_dhaiya": is_dhaiya,
            "phase": phase,
            "phase_number": phase_number,
            "status_label": status_label,
            "natal_moon_sign": moon_sign,
            "natal_moon_sign_name": moon_sign_name,
            "transit_saturn_sign": saturn_sign,
            "transit_saturn_sign_name": saturn_sign_name,
            "saturn_degree_in_sign": round(deg_in_sign, 2),
            "relative_house_from_moon": relative_house,
            "phase_progress_percent": phase_progress_percent,
            "overall_progress_percent": overall_progress_percent,
            "estimated_days_remaining_in_phase": days_remaining_in_phase,
            "estimated_days_remaining_total": days_remaining_total,
            "transit_date": ref_date.strftime("%Y-%m-%d"),
            "daily_survival_actions": daily_survival_actions,
            "warnings": warnings,
            "remedies": remedies,
            "summary": summary
        }
