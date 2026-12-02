from typing import Any

from backend.agent.specialists import resolve_kp_cusp_promise
from backend.engine.event_synthesizer import EventSynthesizer
from backend.interpretations.text_db import get_planet_in_house_reading
from backend.rules.kp_evaluator import KPEvaluator


class AstroToolEngine:
    """
    Deterministic Tool Engine for AstroAgent.
    Extracts, calculates, and organizes astrological facts for any user query.
    """

    def __init__(
        self,
        chart_data: dict,
        evaluator_results: dict,
        dasha_results: dict,
        transit_chart: dict,
    ):
        self.chart = chart_data
        self.evaluator = evaluator_results
        self.dasha = dasha_results
        self.transit = transit_chart
        self.synthesizer = EventSynthesizer(chart_data, evaluator_results, dasha_results)
        self.kp_eval = KPEvaluator(chart_data)

    def generate_secret_brief(self, intent_info: dict, user_question: str) -> str:
        intent = intent_info.get("intent", "GENERAL_TRANSIT_TIMING")
        target_houses = intent_info.get("target_houses", [1, 10])
        primary_planets = intent_info.get("primary_planets", ["Saturn", "Jupiter"])

        # 1. Event Synthesizer evaluation
        synthesizer_map = {
            "MARRIAGE_LOVE": ("Promise", self.synthesizer.evaluate_marriage),
            "CAREER_JOB": ("Career Promise", self.synthesizer.evaluate_career),
            "FINANCE_WEALTH": ("Wealth Potential", self.synthesizer.evaluate_wealth),
        }

        if intent in synthesizer_map:
            label, evaluator_fn = synthesizer_map[intent]
            eval_res = evaluator_fn()
            verdict = eval_res.get("kp_verdict", "NEUTRAL")
            reasoning = " ".join(eval_res.get("reasoning", []))
            tech = eval_res.get("technical_details", "")
            event_findings = f"{label}: {verdict}. Indicators: {reasoning}"
            if tech:
                event_findings = f"{event_findings} ({tech})"
        elif intent == "HEALTH_ANXIETY":
            moon_data = self.chart.get("planets", {}).get("Moon", {})
            asc_data = self.chart.get("ascendant", {})
            event_findings = (
                f"Mental & Physical Health Axis: Ascendant sign {asc_data.get('sign', 'Unknown')}, "
                f"Moon in {moon_data.get('sign', 'Unknown')} (House {moon_data.get('house', 1)})."
            )
        else:
            d9_eval = self.synthesizer.evaluate_d9_fruit()
            verdict = d9_eval.get("kp_verdict", "STABLE")
            reasoning = " ".join(d9_eval.get("reasoning", []))
            event_findings = f"D9 Navamsa Fruit: {verdict}. {reasoning}".strip()

        # 2. KP Cusp Sub-Lord Interpretations using real int/str lookup & promise verification
        kp_cusp_readings = []
        for h in target_houses[:2]:
            cusp_promise = resolve_kp_cusp_promise(self.kp_eval, self.chart, h, intent_info)
            sub_lord = cusp_promise["sub_lord"]
            is_fav = cusp_promise["is_promised"]
            promise_status = "PROMISED" if is_fav else "CHALLENGED/DELAYED"
            sigs = cusp_promise["significators"].get("ordered", [])
            kp_cusp_readings.append(
                f"- House {h} ({cusp_promise['description']}) Sub-Lord {sub_lord} [{promise_status}] "
                f"(Significators: {', '.join(sigs[:5]) or 'None'}): {cusp_promise['reading']}"
            )

        # 3. Dasha Timing Timeline
        current_md = self.dasha.get("current_mahadasha", "Unknown")
        md_end = self.dasha.get("mahadasha_end", "Unknown")
        current_ad = self.dasha.get("current_antardasha", "Unknown")
        ad_end = self.dasha.get("antardasha_end", "Unknown")
        current_pd = self.dasha.get("current_pratyantara", "Unknown")
        pd_end = self.dasha.get("pratyantara_end", "Unknown")

        dasha_summary = (
            f"Active Mahadasha: {current_md} (concludes ~{md_end})\n"
            f"- Sub-Period (Antardasha): {current_ad} (concludes ~{ad_end})\n"
            f"- Micro-Period (Pratyantara): {current_pd} (concludes ~{pd_end})"
        )

        # 4. Transits of Key Cosmic Drivers Today
        transits_summary = []
        for p in ["Saturn", "Jupiter", "Rahu", "Mars"]:
            tr_p = self.transit.get("planets", {}).get(p, {})
            if tr_p:
                sign = tr_p.get("sign", "Unknown")
                house = tr_p.get("house", "Unknown")
                transits_summary.append(f"- Transiting {p}: In {sign} (House {house})")

        # 5. Natal placement for primary planets
        natal_placements = []
        for p in primary_planets[:2]:
            p_data = self.chart.get("planets", {}).get(p, {})
            if p_data:
                sign = p_data.get("sign", "Unknown")
                house = p_data.get("house", 1)
                text_reading = get_planet_in_house_reading(p, house)
                natal_placements.append(f"- Natal {p} in {sign} (House {house}): {text_reading}")

        # 6. Build the Structured Secret Astrologer Brief
        secondary = intent_info.get("secondary_intents", [])
        prashna_flag = intent_info.get("is_prashna_style", False)
        brief = f"""=== ASTROLOGER'S SECRET CHART BRIEF ===
Theme: {intent} (Secondary: {', '.join(secondary) if secondary else 'None'} | Prashna-Style: {prashna_flag})
Question Analyzed: "{user_question}"

DETERMINISTIC EVALUATION:
{event_findings}

KP CUSP SUB-LORD MECHANICS:
{chr(10).join(kp_cusp_readings) if kp_cusp_readings else "Standard cusp alignment."}

NATAL CORE ANCHORS:
{chr(10).join(natal_placements) if natal_placements else "Natal alignments active."}

VIMSHOTTARI DASHA CURRENT TIMING:
{dasha_summary}

CURRENT PLANETARY TRANSITS (TODAY'S SKY):
{chr(10).join(transits_summary)}
======================================="""
        return brief

    def generate_council_brief(
        self,
        intent_info: dict[str, Any],
        user_question: str,
        specialist_reports: list[dict[str, Any]],
    ) -> str:
        """
        Extends the deterministic secret brief with the distilled findings
        of the 4 Celestial Council Specialist Agents.
        """
        base_brief = self.generate_secret_brief(intent_info, user_question)
        if not specialist_reports:
            return base_brief

        council_sections = ["=== CELESTIAL COUNCIL SPECIALIST BRIEFINGS ==="]
        for rep in specialist_reports:
            name = rep.get("name", rep.get("agent_id", "Specialist"))
            role = rep.get("role", "")
            verdict = rep.get("verdict", "")
            confidence = rep.get("confidence", "Moderate")
            findings = rep.get("key_findings", [])
            findings_txt = "\n".join(f"  * {item}" for item in findings)
            council_sections.append(
                f"[{name} — {role} | Confidence: {confidence}]\n"
                f"Verdict: {verdict}\n"
                f"{findings_txt}"
            )
        council_sections.append("=============================================")
        return f"{base_brief}\n\n" + "\n\n".join(council_sections)
