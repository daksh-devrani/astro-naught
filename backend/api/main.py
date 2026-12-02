from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
import logging
import os
import sys
import uuid
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from starlette.responses import JSONResponse

load_dotenv()

# Add parent directory to path to allow importing backend modules when run directly
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from backend.agent.agent import AstroAgent
from backend.agent.intent_router import IntentRouter
from backend.agent.specialists import (
    analyze_sade_sati_safe,
    generate_remedies_safe,
    resolve_ascendant_lord,
    resolve_kp_cusp_promise,
)
from backend.agent.synthesizer import AstrologerSynthesizer
from backend.database import get_report, init_db, save_report
from backend.engine.asteroids import AsteroidEngine
from backend.engine.astrology import AstrologyEngine
from backend.engine.biorhythms import BiorhythmEngine
from backend.engine.cartography import CartographyEngine
from backend.engine.chakras import ChakraEngine
from backend.engine.compiler import PredictionCompiler
from backend.engine.dasha import DashaCalculator
from backend.engine.dreams import DreamInterpretationEngine
from backend.engine.festivals import FestivalEngine
from backend.engine.financial import FinancialEngine
from backend.engine.jaimini import JaiminiEngine
from backend.engine.karmic import KarmicEngine
from backend.engine.lalkitab import LalKitabEngine
from backend.engine.matchmaker import MatchMaker
from backend.engine.math_engine import VedicMathEngine
from backend.engine.moon_phases import MoonPhaseEngine
from backend.engine.muhurat import MuhuratEngine
from backend.engine.namakaran import NamakaranEngine
from backend.engine.numerology import NumerologyEngine
from backend.engine.panchang import PanchangEngine
from backend.engine.progressed import ProgressedChartEngine
from backend.engine.synastry import SynastryEngine
from backend.engine.transits import TransitEngine
from backend.engine.varshphal import VarshphalEngine
from backend.rules.kp_evaluator import KPEvaluator
from backend.security import ContentLengthLimitMiddleware, rate_limit, verify_mobile_hmac

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
IS_PROD = ENVIRONMENT == "production"

def startup_event():
    init_db()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    startup_event()
    yield


app = FastAPI(
    title="Astro-Naught API",
    description="KP (Krishnamurti Paddhati) Astrology Engine",
    version="2.0.0",
    docs_url=None if IS_PROD else "/docs",
    redoc_url=None if IS_PROD else "/redoc",
    openapi_url=None if IS_PROD else "/openapi.json",
    lifespan=lifespan,
)


# 1. Perimeter Shield: Max 64KB Request Body (Stops OOM on Render 512MB RAM)
app.add_middleware(ContentLengthLimitMiddleware, max_content_length=65536)

# 2. Strict CORS Lockdown (No Wildcards)
allowed_origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "https://astro-naught.vercel.app",
]
custom_frontend = os.getenv("FRONTEND_URL")
if custom_frontend:
    allowed_origins.append(custom_frontend)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


# 3. Global Exception Handler (Eliminates Stack Trace Leakage)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})

    trace_id = uuid.uuid4().hex[:8]
    logging.error(f"[ErrorRef: {trace_id}] Unhandled error at {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Processing Error",
            "detail": "An unexpected error occurred while processing calculations.",
            "reference_id": trace_id,
        },
    )


# Initialize engines at startup to load ephemeris or constants once if needed
math_engine = VedicMathEngine()
astrology_engine = AstrologyEngine()
astro_agent = AstroAgent(math_engine=math_engine, astrology_engine=astrology_engine)


def _validate_calendar_date(year: int, month: int, day: int) -> None:
    try:
        datetime(year, month, day)
    except ValueError as exc:
        raise ValueError(f"Invalid calendar date {year:04d}-{month:02d}-{day:02d}: {exc}") from exc


def _build_utc_datetime(
    year: int, month: int, day: int, utc_hour: float, utc_minute: float
) -> datetime:
    return datetime(year, month, day, 0, 0) + timedelta(
        hours=int(utc_hour), minutes=int(utc_minute)
    )


def _extract_planet_degree(entry: Any) -> float:
    if isinstance(entry, dict):
        return float(entry.get("absolute_degree", entry.get("degree", 0.0)) or 0.0)
    if isinstance(entry, (int, float)):
        return float(entry)
    return 0.0


def _build_deterministic_explanation(topic: str, context: str) -> str:
    clean_topic = (topic or "your astrological placement").strip()
    clean_ctx = (context or "").strip()
    snippet = " ".join(clean_ctx.split())[:260]
    if snippet and not snippet.endswith((".", "!", "?")):
        snippet += "."
    return (
        f"In your chart regarding {clean_topic}, the active planetary geometry points directly to the pattern described: "
        f"{snippet or 'your house lords and transiting drivers are currently recalibrating.'} "
        f"In practical terms, this highlights where patience, conscious effort, and timing awareness turn raw planetary friction into steady momentum."
    )


def _build_deterministic_ai_insights(name: str, system_type: str, profile: dict, chart_data: dict) -> str:
    asc = profile.get("ascendant", {})
    asc_sign = asc.get("sign", "Unknown")
    asc_lord = resolve_ascendant_lord(asc, fallback="Unknown")
    planets = chart_data.get("planets", {})
    ev = profile.get("event_synthesis", {})
    career = ev.get("career", {})
    marriage = ev.get("marriage", {})
    yogas = profile.get("classical_yogas", [])
    yoga_names = ", ".join(y.get("name", "") for y in yogas[:4] if isinstance(y, dict) and y.get("name")) or "Balanced house-lord interplay"

    if system_type == "vedic":
        table_rows = [
            "| Planet | D1 Rashi | D9 Navamsa | Soul Strength |",
            "|---|---|---|---|",
        ]
        for p_name in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"):
            p = planets.get(p_name, {})
            if p:
                strength = (
                    "Vargottama"
                    if p.get("is_vargottama")
                    else "Exalted"
                    if p.get("is_exalted")
                    else "Challenged"
                    if (p.get("is_debilitated") or p.get("is_combust"))
                    else "Steady"
                )
                table_rows.append(
                    f"| {p_name} | {p.get('sign', 'Unknown')} | {p.get('d9_sign', 'Unknown')} | {strength} |"
                )
        career_notes = " ".join(career.get("reasoning", []) + career.get("narrative_context", [])[:2])
        marriage_notes = " ".join(marriage.get("reasoning", []) + marriage.get("narrative_context", [])[:2])
        return "\n\n".join(
            [
                f"# 🧭 1. Lagna & Core Personality\n* **Ascendant**: {asc_sign} (Lord: {asc_lord})\n{name}, your {asc_sign} rising frame pairs intuition with lived resilience, guided by {asc_lord} across your core life choices.",
                "# 📊 2. Planetary Strength & Synergy (D1 vs D9)\n" + "\n".join(table_rows),
                f"# 💼 3. The Path of Career & Success\nActive Yogas: {yoga_names}.\n{career_notes or 'Steady disciplined effort builds durable authority over time.'}",
                f"# ⏳ 4. Marriage & Relationship Destiny\n{marriage_notes or 'Partnership matures through mutual clarity and steady emotional presence.'}",
                f"# 📌 5. The Astrologer's Truth\n- Choose the path of patience: {career.get('path_a', 'Build steadily through structured mastery.')}\n- Relationship alignment: {marriage.get('path_a', 'Prioritize emotional maturity over impulsive timing.')}\n- Honor your Lagna Lord ({asc_lord}) with consistent weekly discipline rather than reactive shortcuts.",
            ]
        )

    # KP tactical format
    kp_analysis = profile.get("kp_analysis", {})
    cusps = kp_analysis.get("cusps", {})
    sigs = kp_analysis.get("significators", {})
    rps = kp_analysis.get("ruling_planets", {})

    def _cusp_line(h: int) -> str:
        c = cusps.get(h, cusps.get(str(h), {}))
        return f"Cusp {h}: Sub-Lord **{c.get('sub_lord', 'Unknown')}** (Star Lord: {c.get('star_lord', 'Unknown')})"

    career_sigs = sigs.get(10, sigs.get("10", {})).get("ordered", [])[:3]
    marriage_sigs = sigs.get(7, sigs.get("7", {})).get("ordered", [])[:3]
    rp_list = ", ".join(rps.get("unique_ruling_planets", [])) or "Active daily rulers"

    return "\n\n".join(
        [
            f"# 🧿 1. KP Cusp & Sub-Lord Architecture\n- {_cusp_line(1)}\n- {_cusp_line(7)}\n- {_cusp_line(10)}\nThe celestial geometry for {name} centers on {asc_sign} rising with Ruling Planets ({rp_list}) governing timing precision.",
            "# 📊 2. The Power Players (Significators)\n| Domain | Top KP Significators |\n|---|---|\n"
            f"| Career (House 10) | {', '.join(career_sigs) or 'Balanced'} |\n"
            f"| Marriage (House 7) | {', '.join(marriage_sigs) or 'Balanced'} |",
            f"# 💼 3. Professional & Financial Destiny\n{' '.join(career.get('reasoning', []) + career.get('narrative_context', [])[:2]) or 'Your 10th cusp links professional rise to structured, consistent execution.'}",
            f"# ⏳ 4. Relationship Dynamics\n{' '.join(marriage.get('reasoning', []) + marriage.get('narrative_context', [])[:2]) or 'The 7th cusp Sub-Lord rewards shared long-term goals and patient partnership dialogue.'}",
            f"# 📌 5. The Engineer's Final Truth\n- Prioritize the constructive path: {career.get('path_a', 'Stay anchored in high-leverage execution.')}\n- In relationships, choose discernment: {marriage.get('path_a', 'Value compatibility over haste.')}\n- Synchronize major launches with your Ruling Planets ({rp_list}) for clean activation.",
        ]
    )


# Request Models with Strict Boundary Constraints
class BirthData(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Name of the person.")
    gender: str = Field(..., pattern=r"^(Male|Female|Other|male|female|other)$", description="Gender.")
    year: int = Field(..., ge=1900, le=2100)
    month: int = Field(..., ge=1, le=12)
    day: int = Field(..., ge=1, le=31)
    utc_hour: float = Field(..., ge=0.0, le=24.0, description="Hour in UTC (24-hour format).")
    utc_minute: float = Field(..., ge=0.0, le=59.99, description="Minute in UTC.")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude (-90 to 90).")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude (-180 to 180).")
    ayanamsa_type: str = Field(default="kp", pattern=r"^(kp|lahiri|raman|KP|LAHIRI|RAMAN)$")
    preferred_system: str = Field(default="kp", max_length=20)

    @model_validator(mode="after")
    def validate_birth_datetime(self):
        _validate_calendar_date(self.year, self.month, self.day)
        if self.utc_hour == 24.0 and self.utc_minute > 0.0:
            raise ValueError("utc_minute must be 0 when utc_hour is 24.0.")
        return self


class MatchRequest(BaseModel):
    person_a: BirthData
    person_b: BirthData


class TransitRequest(BaseModel):
    person: BirthData


class AlmanacRequest(BaseModel):
    year: int = Field(..., ge=1900, le=2100)
    month: int = Field(..., ge=1, le=12)
    day: int = Field(..., ge=1, le=31)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)

    @model_validator(mode="after")
    def validate_almanac_date(self):
        _validate_calendar_date(self.year, self.month, self.day)
        return self


class PrashnaRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    question: Optional[str] = Field(None, max_length=500, description="The specific question being asked by the user.")


class ChatTurn(BaseModel):
    role: str = Field(..., max_length=20)
    content: str = Field(..., max_length=2000)


class OracleRequest(BaseModel):
    person: BirthData
    question: str = Field(..., min_length=3, max_length=500, description="Seeker inquiry.")
    history: List[ChatTurn] = Field(default=[], max_length=8)
    summary: Optional[str] = Field(default="", max_length=2000)


class RulingPlanetRequest(BaseModel):
    year: int = Field(..., ge=1900, le=2100)
    month: int = Field(..., ge=1, le=12)
    day: int = Field(..., ge=1, le=31)
    utc_hour: float = Field(..., ge=0.0, le=24.0)
    utc_minute: float = Field(..., ge=0.0, le=59.99)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)

    @model_validator(mode="after")
    def validate_ruling_datetime(self):
        _validate_calendar_date(self.year, self.month, self.day)
        if self.utc_hour == 24.0 and self.utc_minute > 0.0:
            raise ValueError("utc_minute must be 0 when utc_hour is 24.0.")
        return self


class ShareRequest(BaseModel):
    type: str = Field(..., max_length=50)
    input_payload: Dict[str, Any]
    result_payload: Dict[str, Any]
    source_report_code: Optional[str] = Field(None, max_length=50)


class ExplainRequest(BaseModel):
    context: str = Field(..., max_length=3000)
    topic: str = Field(..., max_length=100)


@app.get("/")
def health_check():
    return {"status": "ok", "service": "Astro-Naught KP Engine", "version": "2.0.0"}


@app.post("/api/v1/chart", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def generate_chart(data: BirthData):
    """
    Returns the raw mathematical astrological chart data including planets, houses,
    KP cusps with sub-lords, KP significators, remedies, biorhythm timeline, and Sade Sati tracker.
    """
    math_output = math_engine.calculate_positions(
        data.year,
        data.month,
        data.day,
        data.utc_hour,
        data.utc_minute,
        data.latitude,
        data.longitude,
        data.ayanamsa_type,
    )
    chart_data = astrology_engine.generate_chart(math_output, data.ayanamsa_type.upper())

    chart_data["personal_info"] = {
        "name": data.name,
        "gender": data.gender,
        "year": data.year,
        "month": data.month,
        "day": data.day,
        "hour": int(data.utc_hour),
        "minute": int(data.utc_minute),
    }

    # Add Lal Kitab Remedies
    lalkitab_engine = LalKitabEngine(chart_data)
    chart_data["lal_kitab_remedies"] = lalkitab_engine.get_remedies()

    # Add Personalized Remedies (Gemstones, Rudraksha, Mantras)
    chart_data["remedies"] = generate_remedies_safe(chart_data)

    # Add Numerology
    chart_data["numerology"] = NumerologyEngine.generate_report(
        name=data.name, day=data.day, month=data.month, year=data.year
    )

    # Add Baby Naming (Namakaran)
    moon_nak = chart_data.get("moon_attributes", {}).get("nakshatra")
    moon_pada = chart_data.get("moon_attributes", {}).get("pada")
    if moon_nak and moon_pada:
        chart_data["namakaran"] = NamakaranEngine.get_naming_letters(moon_nak, moon_pada)

    # Add Jaimini Astrology (Chara Karakas)
    chart_data["jaimini_karakas"] = JaiminiEngine.calculate_chara_karakas(chart_data.get("planets", {}))

    # Add Chakra Alignment & Health
    chart_data["chakras"] = ChakraEngine.get_chakra_alignment(chart_data.get("planets", {}))

    # Add Biorhythms (Current Status + 30-day Timeline)
    biorhythms = BiorhythmEngine.calculate_cycles(data.year, data.month, data.day)
    timeline_fn = getattr(BiorhythmEngine, "calculate_timeline", None)
    if callable(timeline_fn):
        biorhythms["timeline"] = timeline_fn(data.year, data.month, data.day, days=30)
    chart_data["biorhythms"] = biorhythms

    # Add Progressed Chart insights
    chart_data["progressed_chart"] = ProgressedChartEngine.calculate_progressed_date(
        data.year, data.month, data.day
    )

    # Add Past Life / Karmic Reading
    chart_data["karmic_debts"] = KarmicEngine.generate_reading(chart_data)

    # Add Astro-Cartography
    chart_data["astro_cartography"] = CartographyEngine.get_locational_insights(chart_data)

    # Add Varshphal (Solar Return for current year)
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    chart_data["varshphal"] = VarshphalEngine.generate_yearly_report(chart_data, now.year, data.year)

    # Add Financial Astrology
    chart_data["financial"] = FinancialEngine.get_wealth_profile(chart_data)

    # Add Asteroids & Fixed Stars
    chart_data["asteroids"] = AsteroidEngine.analyze_fixed_stars(chart_data)

    # Add Today's Saturn Transit Sade Sati Tracker
    transit_math = math_engine.calculate_positions(
        now.year,
        now.month,
        now.day,
        float(now.hour),
        float(now.minute),
        data.latitude,
        data.longitude,
        data.ayanamsa_type,
    )
    saturn_transit_deg = _extract_planet_degree(transit_math.get("Planets", {}).get("Saturn", 0.0))
    chart_data["sade_sati_tracker"] = analyze_sade_sati_safe(chart_data, saturn_transit_deg, now)

    return chart_data


@app.post("/api/v1/predictions", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def generate_predictions(data: BirthData):
    """
    Analyzes the chart and returns a compiled deterministic profile with both
    classical Jyotish and KP analysis ready for an AI styling wrapper.
    """
    math_output = math_engine.calculate_positions(
        data.year,
        data.month,
        data.day,
        data.utc_hour,
        data.utc_minute,
        data.latitude,
        data.longitude,
        data.ayanamsa_type,
    )
    chart_data = astrology_engine.generate_chart(math_output, data.ayanamsa_type.upper())

    chart_data["personal_info"] = {
        "name": data.name,
        "gender": data.gender,
        "year": data.year,
        "month": data.month,
        "day": data.day,
        "hour": int(data.utc_hour),
        "minute": int(data.utc_minute),
    }

    compiler = PredictionCompiler(chart_data)
    return compiler.build_full_profile()


@app.post("/api/v1/match", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def match_charts(data: MatchRequest):
    """
    Compares two charts for deterministic compatibility and composite synastry.
    """
    math_output_a = math_engine.calculate_positions(
        data.person_a.year,
        data.person_a.month,
        data.person_a.day,
        data.person_a.utc_hour,
        data.person_a.utc_minute,
        data.person_a.latitude,
        data.person_a.longitude,
        data.person_a.ayanamsa_type,
    )
    chart_a = astrology_engine.generate_chart(math_output_a, data.person_a.ayanamsa_type.upper())

    math_output_b = math_engine.calculate_positions(
        data.person_b.year,
        data.person_b.month,
        data.person_b.day,
        data.person_b.utc_hour,
        data.person_b.utc_minute,
        data.person_b.latitude,
        data.person_b.longitude,
        data.person_b.ayanamsa_type,
    )
    chart_b = astrology_engine.generate_chart(math_output_b, data.person_b.ayanamsa_type.upper())

    matcher = MatchMaker(chart_a, chart_b)
    result = matcher.run_match()

    social_synastry = SynastryEngine.calculate_friendship_compatibility(chart_a, chart_b)
    result["social_synastry"] = social_synastry

    return {
        "person_a_info": {"name": data.person_a.name, "ascendant": chart_a.get("ascendant", {}).get("sign")},
        "person_b_info": {"name": data.person_b.name, "ascendant": chart_b.get("ascendant", {}).get("sign")},
        "match_report": result,
    }


@app.post("/api/v1/explain", dependencies=[Depends(rate_limit(requests_per_minute=10))])
def get_ai_explanation(data: ExplainRequest):
    """
    Acts as a 'Translator' for the deterministic engine.
    Cascades Groq -> Gemini -> Ollama -> Pure-Python deterministic translator.
    """
    system_prompt = (
        "You are an expert Vedic astrologer acting as an AI Translator. "
        "Explain the raw astrological data to the user in 2-4 plain-English, encouraging sentences. "
        "Explicitly name the specific planets, houses, or signs causing this effect."
    )
    user_prompt = (
        f"Context from the engine about '{data.topic}':\n"
        f"{data.context}\n\n"
        "Explanation:"
    )

    text, mode = AstrologerSynthesizer.call_llm_cascade(
        system_prompt, user_prompt, max_tokens=300, temperature=0.7
    )
    if text and mode:
        return {"explanation": text, "synthesis_mode": mode}

    return {
        "explanation": _build_deterministic_explanation(data.topic, data.context),
        "synthesis_mode": "deterministic-translator",
    }


@app.post("/api/v1/share", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def create_share_link(data: ShareRequest):
    """Saves a generated report snapshot and returns a short link code."""
    short_code = save_report(
        report_type=data.type,
        input_payload=data.input_payload,
        result_payload=data.result_payload,
        source_report_code=data.source_report_code,
    )
    return {"short_code": short_code}


@app.get("/api/v1/share/{short_code}", dependencies=[Depends(rate_limit(requests_per_minute=30))])
def read_share_link(short_code: str):
    """Retrieves a shared report snapshot and increments the view count."""
    report = get_report(short_code)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found or link expired.")
    return report


@app.post("/api/v1/transits", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def get_daily_transits(data: TransitRequest):
    """
    Calculates the user's natal chart, overlays today's planetary transits,
    and returns daily insights, all 9 planet transits, dreams, and Sade Sati tracker.
    """
    math_output_natal = math_engine.calculate_positions(
        data.person.year,
        data.person.month,
        data.person.day,
        data.person.utc_hour,
        data.person.utc_minute,
        data.person.latitude,
        data.person.longitude,
        data.person.ayanamsa_type,
    )
    natal_chart = astrology_engine.generate_chart(math_output_natal, data.person.ayanamsa_type.upper())

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    math_output_transit = math_engine.calculate_positions(
        now.year,
        now.month,
        now.day,
        12.0,
        0.0,
        data.person.latitude,
        data.person.longitude,
        data.person.ayanamsa_type,
    )
    transit_chart = astrology_engine.generate_chart(math_output_transit, data.person.ayanamsa_type.upper())

    transit_engine = TransitEngine(natal_chart, transit_chart["planets"])
    insights = transit_engine.generate_daily_insights()

    all_transits_fn = getattr(transit_engine, "generate_all_planet_transits", None)
    all_transits = all_transits_fn() if callable(all_transits_fn) else []

    saturn_deg = _extract_planet_degree(transit_chart.get("planets", {}).get("Saturn", 0.0))
    sade_sati_tracker = analyze_sade_sati_safe(natal_chart, saturn_deg, now)

    transit_moon_sign = transit_chart["planets"].get("Moon", {}).get("sign", "Unknown")
    dream_insights = DreamInterpretationEngine.interpret_dreams(natal_chart, transit_moon_sign)

    return {
        "date": now.strftime("%Y-%m-%d"),
        "insights": insights,
        "all_transits": all_transits,
        "sade_sati_tracker": sade_sati_tracker,
        "dreams": dream_insights,
    }


@app.post("/api/v1/almanac", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def get_daily_almanac(data: AlmanacRequest):
    """
    Returns the daily Panchang, sun times, Choghadiya, and Auspicious/Inauspicious timings (Muhurat)
    for a given location and date.
    """
    math_output = math_engine.calculate_positions(
        data.year, data.month, data.day, 12.0, 0.0, data.latitude, data.longitude, "kp"
    )
    planets_raw = math_output.get("Planets", {})
    sun_deg = _extract_planet_degree(planets_raw.get("Sun", 0.0))
    moon_deg = _extract_planet_degree(planets_raw.get("Moon", 0.0))

    panchang = PanchangEngine.generate_panchang(sun_deg, moon_deg)
    rahu_kaal = MuhuratEngine.calculate_rahu_kaal(data.year, data.month, data.day, data.latitude, data.longitude)
    abhijit = MuhuratEngine.calculate_abhijit_muhurat(data.year, data.month, data.day, data.latitude, data.longitude)

    get_sun_times_fn = getattr(MuhuratEngine, "get_sun_times", None)
    sun_times = (
        get_sun_times_fn(data.year, data.month, data.day, data.latitude, data.longitude)
        if callable(get_sun_times_fn)
        else {}
    )
    gulika_fn = getattr(MuhuratEngine, "calculate_gulika_kaal", None)
    gulika_kaal = (
        gulika_fn(data.year, data.month, data.day, data.latitude, data.longitude)
        if callable(gulika_fn)
        else None
    )
    yamaganda_fn = getattr(MuhuratEngine, "calculate_yamaganda_kaal", None)
    yamaganda_kaal = (
        yamaganda_fn(data.year, data.month, data.day, data.latitude, data.longitude)
        if callable(yamaganda_fn)
        else None
    )
    choghadiya_fn = getattr(MuhuratEngine, "calculate_choghadiya", None)
    choghadiya = (
        choghadiya_fn(data.year, data.month, data.day, data.latitude, data.longitude)
        if callable(choghadiya_fn)
        else {}
    )

    moon_phase = MoonPhaseEngine.get_phase_and_rituals(sun_deg, moon_deg)
    tithi_data = PanchangEngine.calculate_tithi(sun_deg, moon_deg)
    festival = FestivalEngine.get_todays_festival(tithi_data["tithi_number"])

    return {
        "date": f"{data.year}-{data.month:02d}-{data.day:02d}",
        "panchang": panchang,
        "moon_phase": moon_phase,
        "festival": festival,
        "sun_times": sun_times,
        "choghadiya": choghadiya,
        "muhurat": {
            "rahu_kaal": rahu_kaal,
            "abhijit_muhurat": abhijit,
            "gulika_kaal": gulika_kaal,
            "yamaganda_kaal": yamaganda_kaal,
        },
    }


_PRASHNA_INTENT_CUSP = {
    "MARRIAGE_LOVE": 7,
    "CAREER_JOB": 10,
    "FINANCE_WEALTH": 2,
    "HEALTH_ANXIETY": 1,
    "FOREIGN_TRAVEL": 12,
    "EDUCATION_STUDY": 9,
    "PROPERTY_HOME": 4,
    "SPIRITUAL_KARMA": 9,
    "GENERAL_TRANSIT_TIMING": 11,
}


@app.post("/api/v1/prashna", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def generate_prashna(data: PrashnaRequest):
    """
    Horary Astrology (KP Prashna Kundali).
    Generates a chart for the exact moment of inquiry and evaluates 1st cusp promise,
    question-domain cusp promise, and Ruling Planets for a clear Yes/No verdict.
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    math_output = math_engine.calculate_positions(
        now.year,
        now.month,
        now.day,
        float(now.hour),
        float(now.minute),
        data.latitude,
        data.longitude,
        "kp",
    )
    chart_data = astrology_engine.generate_chart(math_output, "KP")

    intent_info = IntentRouter.classify(data.question or "")
    intent_name = intent_info.get("intent", "GENERAL_TRANSIT_TIMING")
    domain_house = _PRASHNA_INTENT_CUSP.get(intent_name, 11)

    kp_eval = KPEvaluator(chart_data)
    cusp_1_res = resolve_kp_cusp_promise(kp_eval, chart_data, 1, {"life_query_key": "health", "target_houses": [1, 5, 11]})
    domain_res = resolve_kp_cusp_promise(kp_eval, chart_data, domain_house, intent_info)
    ruling_planets = kp_eval.get_ruling_planets(now)

    cusp_1_ok = bool(cusp_1_res["is_promised"])
    domain_ok = bool(domain_res["is_promised"])
    rp_set = set(ruling_planets.get("unique_ruling_planets", []))
    sub_lord_in_rp = domain_res["sub_lord"] in rp_set

    if domain_ok and (cusp_1_ok or sub_lord_in_rp):
        yes_no_verdict = "FAVORABLE / LIKELY YES"
    elif domain_ok or cusp_1_ok:
        yes_no_verdict = "MIXED / DELAYED"
    else:
        yes_no_verdict = "CHALLENGING / UNLIKELY"

    asc_lord = chart_data.get("ascendant", {}).get("kp_star_lord")
    moon_data = chart_data.get("planets", {}).get("Moon", {})
    moon_house = moon_data.get("house_vedic")

    reasoning = [
        (
            f"1st Cusp (Querent vitality): Sub-Lord {cusp_1_res['sub_lord']} signifies houses "
            f"{cusp_1_res['sub_lord_signifies'] or 'none'} -> {'Favorable' if cusp_1_ok else 'Strained'}."
        ),
        (
            f"House {domain_house} Cusp ({intent_name}): Sub-Lord {domain_res['sub_lord']} signifies houses "
            f"{domain_res['sub_lord_signifies'] or 'none'} -> {'PROMISED' if domain_ok else 'OBSTRUCTED'}."
        ),
        (
            f"Ruling Planets at moment: {', '.join(ruling_planets.get('unique_ruling_planets', []))}. "
            f"Domain Sub-Lord {domain_res['sub_lord']} "
            f"{'aligns directly with' if sub_lord_in_rp else 'is outside'} current Ruling Planets."
        ),
        (
            f"Prashna Moon sits in {moon_data.get('sign', 'Unknown')} (House {moon_house or '?'}), "
            f"reflecting the querent's active focus."
        ),
    ]

    return {
        "question": data.question,
        "timestamp": now.strftime("%Y-%m-%d %H:%M:%S UTC"),
        "chart": chart_data,
        "intent_detected": intent_name,
        "yes_no_verdict": yes_no_verdict,
        "ruling_planets": ruling_planets,
        "reasoning": reasoning,
        "prashna_insights": {
            "ascendant_lord": asc_lord,
            "moon_house_placement": moon_house,
            "intent_detected": intent_name,
            "target_house": domain_house,
            "cusp_1_promise": {
                "sub_lord": cusp_1_res["sub_lord"],
                "is_promised": cusp_1_ok,
                "signifies_houses": cusp_1_res["sub_lord_signifies"],
                "reading": cusp_1_res["reading"],
            },
            "domain_cusp_promise": {
                "house": domain_house,
                "sub_lord": domain_res["sub_lord"],
                "is_promised": domain_ok,
                "signifies_houses": domain_res["sub_lord_signifies"],
                "reading": domain_res["reading"],
            },
            "ruling_planets": ruling_planets,
            "yes_no_verdict": yes_no_verdict,
            "reasoning": reasoning,
            "note": (
                "Evaluated via KP Horary (Prashna): 1st cusp vitality, domain cusp Sub-Lord promise, "
                "and live Ruling Planets synchronization."
            ),
        },
    }


@app.post("/api/v1/ruling-planets", dependencies=[Depends(rate_limit(requests_per_minute=20))])
def get_ruling_planets(data: RulingPlanetRequest):
    """
    Returns the 5 Ruling Planets for a given datetime and location.
    Used in KP horary astrology for precise timing of events.
    """
    math_output = math_engine.calculate_positions(
        data.year,
        data.month,
        data.day,
        data.utc_hour,
        data.utc_minute,
        data.latitude,
        data.longitude,
        "kp",
    )
    chart_data = astrology_engine.generate_chart(math_output, "KP")

    query_dt = _build_utc_datetime(
        data.year, data.month, data.day, data.utc_hour, data.utc_minute
    )

    evaluator = KPEvaluator(chart_data)
    return evaluator.get_ruling_planets(query_dt)


@app.post("/api/v1/ai-insights", dependencies=[Depends(rate_limit(requests_per_minute=6))])
def generate_ai_insights(data: BirthData):
    """
    Wraps the deterministic KP/Vedic prediction engine and generates a polished reading
    via Groq -> Gemini -> Ollama -> Pure-Python deterministic fallback.
    """
    math_output = math_engine.calculate_positions(
        data.year,
        data.month,
        data.day,
        data.utc_hour,
        data.utc_minute,
        data.latitude,
        data.longitude,
        data.ayanamsa_type,
    )
    chart_data = astrology_engine.generate_chart(math_output, data.ayanamsa_type.upper())

    chart_data["personal_info"] = {
        "name": data.name,
        "gender": data.gender,
        "year": data.year,
        "month": data.month,
        "day": data.day,
        "hour": int(data.utc_hour),
        "minute": int(data.utc_minute),
    }

    compiler = PredictionCompiler(chart_data)
    profile = compiler.build_full_profile()

    system_type = data.preferred_system.lower()
    if system_type == "vedic":
        system_prompt = "You are an elite Vedic astrology analyst translating deterministic birth-chart findings into deeply insightful, human-centered prose."
        prompt = f"""Perform a deep-layer, soulful reading for {data.name}.
CRITICAL RULES:
- DO NOT mention raw scores, percentages, or JSON key names.
- Structure into 5 Markdown headings: # 🧭 1. Lagna & Core Personality, # 📊 2. Planetary Strength & Synergy (D1 vs D9), # 💼 3. The Path of Career & Success, # ⏳ 4. Marriage & Relationship Destiny, # 📌 5. The Astrologer's Truth.

Ascendant: {profile.get("ascendant", {}).get("sign", "Unknown")} (Lord: {resolve_ascendant_lord(profile.get("ascendant"), fallback="Unknown")})
Career Context: {json.dumps(profile.get("event_synthesis", {}).get("career", {}).get("narrative_context", []))}
Marriage Context: {json.dumps(profile.get("event_synthesis", {}).get("marriage", {}).get("narrative_context", []))}
Yogas: {json.dumps(profile.get("classical_yogas", []))}
DATA CONTEXT:
{json.dumps(profile, default=str)[:8000]}
"""
    else:
        system_prompt = "You are an elite KP (Krishnamurti Paddhati) astrology engineer translating cusp Sub-Lord and significator findings into clear, tactical human guidance."
        prompt = f"""Perform a high-precision Sub-Lord analysis for {data.name}.
CRITICAL RULES:
- DO NOT mention raw scores, percentages, or JSON key names.
- Structure into 5 Markdown headings: # 🧿 1. KP Cusp & Sub-Lord Architecture, # 📊 2. The Power Players (Significators), # 💼 3. Professional & Financial Destiny, # ⏳ 4. Relationship Dynamics, # 📌 5. The Engineer's Final Truth.

Career Context: {json.dumps(profile.get("event_synthesis", {}).get("career", {}).get("narrative_context", []))}
Marriage Context: {json.dumps(profile.get("event_synthesis", {}).get("marriage", {}).get("narrative_context", []))}
DATA CONTEXT:
{json.dumps(profile, default=str)[:8000]}
"""

    text, mode = AstrologerSynthesizer.call_llm_cascade(
        system_prompt, prompt, max_tokens=1200, temperature=0.7
    )
    if text and mode:
        return {"ai_reading": text, "synthesis_mode": mode}

    return {
        "ai_reading": _build_deterministic_ai_insights(data.name, system_type, profile, chart_data),
        "synthesis_mode": "deterministic-insights",
    }


@app.post(
    "/api/v1/oracle",
    dependencies=[Depends(rate_limit(requests_per_minute=6)), Depends(verify_mobile_hmac)],
)
def ask_oracle(data: OracleRequest):
    """
    AstroAgent Multi-Agent Celestial Council Interactive Consultation Endpoint.
    Protected by Rate Limiting (6 req/min) and dual-path Mobile HMAC / Web Origin verification.
    """
    return astro_agent.consult(
        person_data=data.person,
        question=data.question,
        history=[m.model_dump() for m in data.history],
        summary=data.summary or "",
    )


if __name__ == "__main__":
    import uvicorn

    print("Starting Astro-Naught KP Engine API on Port 8000...")
    uvicorn.run("backend.api.main:app", host="0.0.0.0", port=8000, reload=True)
