from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

from backend.agent.intent_router import IntentRouter
from backend.agent.memory import MemoryEngine
from backend.agent.specialists import (
    ChronosTimingAgent,
    KPEngineerAgent,
    ParashariAgent,
    RemedyCounselorAgent,
    make_specialist_report,
)
from backend.agent.synthesizer import AstrologerSynthesizer
from backend.agent.tools import AstroToolEngine
from backend.engine.dasha import DashaCalculator
from backend.rules.kp_evaluator import KPEvaluator


class AstroAgent:
    """
    The AstroAgent Master Coordinator for Astro-Naught's Multi-Agent Celestial Council.
    Fuses deterministic planetary calculation engines, 4 concurrent specialist agents,
    rolling memory compaction, and voice/deterministic synthesis.
    """

    def __init__(self, math_engine, astrology_engine):
        self.math_engine = math_engine
        self.astrology_engine = astrology_engine

    @staticmethod
    def _run_specialist_safe(fn, agent_cls, *args) -> dict[str, Any]:
        try:
            return fn(*args)
        except Exception as exc:
            return make_specialist_report(
                agent_id=getattr(agent_cls, "agent_id", "specialist"),
                name=getattr(agent_cls, "name", "Celestial Specialist"),
                role=getattr(agent_cls, "role", "Advisory Specialist"),
                focus=getattr(agent_cls, "focus", "Astrological analysis"),
                verdict="Analysis completed with partial chart signals.",
                key_findings=[f"Fallback advisory active ({type(exc).__name__})."],
                confidence="Moderate",
            )

    def consult(
        self,
        person_data,
        question: str,
        history: list | None = None,
        summary: str = "",
    ) -> dict[str, Any]:
        history = history or []
        updated_summary = summary
        recent_messages = list(history)

        # 1. Rolling Memory Compaction (if conversation turns exceed 5 messages)
        if len(recent_messages) > 5:
            oldest_user = recent_messages[0].get("content", "")
            oldest_oracle = recent_messages[1].get("content", "")
            try:
                updated_summary = MemoryEngine.compact_memory(
                    updated_summary, oldest_user, oldest_oracle
                )
            except Exception as e:
                print(f"[AstroAgent] Memory compaction warning: {e}")
            recent_messages = recent_messages[-5:]

        # 2. Deterministic Natal Chart Calculation
        math_output = self.math_engine.calculate_positions(
            person_data.year,
            person_data.month,
            person_data.day,
            person_data.utc_hour,
            person_data.utc_minute,
            person_data.latitude,
            person_data.longitude,
            person_data.ayanamsa_type,
        )
        chart_data = self.astrology_engine.generate_chart(
            math_output, person_data.ayanamsa_type.upper()
        )
        chart_data["personal_info"] = {
            "name": person_data.name,
            "gender": person_data.gender,
            "year": person_data.year,
            "month": person_data.month,
            "day": person_data.day,
            "hour": int(person_data.utc_hour),
            "minute": int(person_data.utc_minute),
        }

        # 3. Calculate Vimshottari Dasha Periods (fix absolute_degree lookup & utc_hour=24.0 safety)
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        moon_data = chart_data.get("planets", {}).get("Moon", {})
        moon_lon = float(
            moon_data.get("absolute_degree", moon_data.get("longitude", 0.0)) or 0.0
        )
        nakshatra_length = 360.0 / 27.0
        moon_nak_idx = int((moon_lon % 360.0) / nakshatra_length)
        moon_deg_in_nak = (moon_lon % 360.0) % nakshatra_length
        birth_date = datetime(
            person_data.year, person_data.month, person_data.day, 0, 0
        ) + timedelta(
            hours=int(person_data.utc_hour), minutes=int(person_data.utc_minute)
        )
        dasha_calc = DashaCalculator(moon_nak_idx, moon_deg_in_nak, birth_date)
        dasha_results = dasha_calc.calculate_dashas(now)

        # 4. KP Evaluator Rules Analysis
        kp_eval = KPEvaluator(chart_data)
        evaluator_results = kp_eval.build_full_kp_analysis(dasha_results)

        # 5. Calculate Real-Time Planetary Transits (Current Moment)
        math_output_transit = self.math_engine.calculate_positions(
            now.year,
            now.month,
            now.day,
            float(now.hour),
            float(now.minute),
            person_data.latitude,
            person_data.longitude,
            person_data.ayanamsa_type,
        )
        transit_chart = self.astrology_engine.generate_chart(
            math_output_transit, person_data.ayanamsa_type.upper()
        )

        # 6. Intent Classification & Concurrent 4-Specialist Celestial Council
        intent_info = IntentRouter.classify(question)
        parashari_agent = ParashariAgent()
        kp_agent = KPEngineerAgent()
        chronos_agent = ChronosTimingAgent()
        remedy_agent = RemedyCounselorAgent()

        with ThreadPoolExecutor(max_workers=4) as executor:
            f_parashari = executor.submit(
                self._run_specialist_safe,
                parashari_agent.analyze,
                ParashariAgent,
                chart_data,
                intent_info,
                dasha_results,
            )
            f_kp = executor.submit(
                self._run_specialist_safe,
                kp_agent.analyze,
                KPEngineerAgent,
                chart_data,
                intent_info,
                dasha_results,
                evaluator_results,
            )
            f_chronos = executor.submit(
                self._run_specialist_safe,
                chronos_agent.analyze,
                ChronosTimingAgent,
                chart_data,
                intent_info,
                dasha_results,
                transit_chart,
                dasha_calc,
                person_data.year,
            )
            f_remedy = executor.submit(
                self._run_specialist_safe,
                remedy_agent.analyze,
                RemedyCounselorAgent,
                chart_data,
                intent_info,
                dasha_results,
            )

            specialist_reports = [
                f_parashari.result(),
                f_kp.result(),
                f_chronos.result(),
                f_remedy.result(),
            ]

        # 7. Council Brief & Multi-Agent Synthesis
        tool_engine = AstroToolEngine(
            chart_data, evaluator_results, dasha_results, transit_chart
        )
        council_brief = tool_engine.generate_council_brief(
            intent_info, question, specialist_reports
        )

        answer, synthesis_mode = AstrologerSynthesizer.generate_council_reading(
            user_name=person_data.name,
            question=question,
            secret_brief=council_brief,
            rolling_summary=updated_summary,
            recent_history=recent_messages,
            intent_info=intent_info,
            specialist_reports=specialist_reports,
            chart_data=chart_data,
            dasha_results=dasha_results,
            transit_chart=transit_chart,
        )

        return {
            "answer": answer,
            "updated_summary": updated_summary,
            "intent_detected": intent_info.get("intent", "GENERAL_TRANSIT_TIMING"),
            "synthesis_mode": synthesis_mode,
            "agent_trace": specialist_reports,
        }
