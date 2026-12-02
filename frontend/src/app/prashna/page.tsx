"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Compass,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Moon,
  Star,
  Crosshair,
} from "lucide-react";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import NorthIndianChart from "@/components/charts/NorthIndianChart";
import LocationPicker from "@/components/ui/LocationPicker";
import { useUser } from "@/context/UserContext";
import { apiPost, mapChartToNorthIndianHouses } from "@/lib/api";

interface DomainPromiseInfo {
  house?: number;
  sub_lord?: string;
  is_promised?: boolean;
  signifies_houses?: number[];
  reading?: string;
}

interface PrashnaInsights {
  ascendant_lord?: string;
  ascendant_sub_lord?: string;
  moon_house_placement?: number;
  moon_nakshatra?: string;
  intent_detected?: string;
  target_house?: number;
  cusp_1_promise?: DomainPromiseInfo;
  domain_cusp_promise?: DomainPromiseInfo;
  question_cusp?: string;
  question_cusp_sub_lord?: string;
  promise?: string;
  yes_no_verdict?:
    | string
    | { verdict?: string; label?: string; confidence?: number; summary?: string };
  reasoning?: string[];
  timing_note?: string;
  note?: string;
}

interface PrashnaApiResponse {
  question?: string;
  timestamp?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  chart?: any;
  intent_detected?: string;
  yes_no_verdict?:
    | string
    | { verdict?: string; label?: string; confidence?: number; summary?: string };
  reasoning?: string[];
  ascendant_star_lord?: string;
  ascendant_sub_lord?: string;
  question_cusp?: string;
  question_cusp_sub_lord?: string;
  promise?: string;
  moon_house?: number;
  moon_nakshatra?: string;
  timing_note?: string;
  prashna_insights?: PrashnaInsights;
}

interface RulingPlanetsApiResponse {
  day_lord: string;
  moon_sign_lord: string;
  moon_star_lord: string;
  lagna_sign_lord: string;
  lagna_star_lord: string;
  all_ruling_planets?: string[];
  unique_ruling_planets?: string[];
  query_datetime?: string;
}

const PRESET_QUESTIONS = [
  "Will this partnership or venture succeed?",
  "Should I accept this job offer or career shift now?",
  "Will the pending financial payment or deal close soon?",
  "Is relocating or traveling abroad favorable this quarter?",
];

function formatUtcTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}:${ss} UTC`;
}

function getVerdictBannerStyle(verdictText: string): {
  bg: string;
  badge: string;
} {
  const upper = verdictText.toUpperCase();
  if (
    upper.includes("YES") ||
    upper.includes("FAVOR") ||
    upper.includes("PROMIS") ||
    upper.includes("STRONG")
  ) {
    return {
      bg: "bg-[#0E8A5F] text-white border-[#0D1117]",
      badge: "POSITIVE HORARY SIGNAL",
    };
  }
  if (
    upper.includes("UNLIKELY") ||
    upper.includes("CHALLENG") ||
    upper.includes("NO") ||
    upper.includes("DENIED") ||
    upper.includes("AVOID") ||
    upper.includes("BLOCK")
  ) {
    return {
      bg: "bg-[#C82333] text-white border-[#0D1117]",
      badge: "CAUTION / OBSTACLES LIKELY",
    };
  }
  return {
    bg: "bg-[#C97A00] text-white border-[#0D1117]",
    badge: "CONDITIONAL / EFFORT NEEDED",
  };
}

export default function PrashnaPage() {
  const { primaryProfile } = useUser();

  const [question, setQuestion] = useState(
    "Will this partnership or venture succeed?"
  );
  const [latitude, setLatitude] = useState<number>(() =>
    Number.isFinite(Number(primaryProfile?.latitude))
      ? Number(primaryProfile.latitude)
      : 28.6139
  );
  const [longitude, setLongitude] = useState<number>(() =>
    Number.isFinite(Number(primaryProfile?.longitude))
      ? Number(primaryProfile.longitude)
      : 77.209
  );
  const [locationLabel, setLocationLabel] = useState<string>(
    () =>
      primaryProfile?.location_name ||
      primaryProfile?.locationName ||
      "New Delhi, Delhi, India"
  );

  const [utcClock, setUtcClock] = useState<string>("SYNCING LIVE UTC...");
  const [isCasting, setIsCasting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prashnaResult, setPrashnaResult] = useState<PrashnaApiResponse | null>(
    null
  );
  const [rulingPlanets, setRulingPlanets] =
    useState<RulingPlanetsApiResponse | null>(null);

  useEffect(() => {
    const tick = () => setUtcClock(formatUtcTimestamp(new Date()));
    const initTimer = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const handleCastPrashna = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuestion = question.trim();
    if (cleanQuestion.length < 3) {
      setError("Please enter a specific horary question (at least 3 characters).");
      return;
    }

    setIsCasting(true);
    setError(null);

    const now = new Date();

    try {
      const [prashnaRes, rulingRes] = await Promise.all([
        apiPost<PrashnaApiResponse>("/api/v1/prashna", {
          latitude,
          longitude,
          question: cleanQuestion,
        }),
        apiPost<RulingPlanetsApiResponse>("/api/v1/ruling-planets", {
          year: now.getUTCFullYear(),
          month: now.getUTCMonth() + 1,
          day: now.getUTCDate(),
          utc_hour: now.getUTCHours(),
          utc_minute: now.getUTCMinutes(),
          latitude,
          longitude,
        }),
      ]);

      setPrashnaResult(prashnaRes);
      setRulingPlanets(rulingRes);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to cast Prashna Horary chart and Ruling Planets.";
      setError(msg);
    } finally {
      setIsCasting(false);
    }
  };

  const prashnaHouses = useMemo(() => {
    if (!prashnaResult?.chart) return [];
    return mapChartToNorthIndianHouses(prashnaResult.chart, "D1", "kp");
  }, [prashnaResult]);

  // Extract horary fields cleanly with fallback telemetry from live chart + ruling planets.
  const horaryTelemetry = useMemo(() => {
    if (!prashnaResult) return null;

    const chart = prashnaResult.chart || {};
    const insights = prashnaResult.prashna_insights || {};
    const asc = chart.ascendant || {};
    const moon = chart.planets?.Moon || {};
    const cusps = chart.kp_cusps || {};

    const ascSign = asc.sign || "Unknown";
    const domainPromise = insights.domain_cusp_promise;
    const cusp1Promise = insights.cusp_1_promise;
    const targetHouse = domainPromise?.house || insights.target_house;
    const intentLabel =
      prashnaResult.intent_detected || insights.intent_detected || "";

    const ascStarLord =
      prashnaResult.ascendant_star_lord ||
      insights.ascendant_lord ||
      asc.kp_star_lord ||
      rulingPlanets?.lagna_star_lord ||
      "Unknown";
    const ascSubLord =
      cusp1Promise?.sub_lord ||
      prashnaResult.ascendant_sub_lord ||
      insights.ascendant_sub_lord ||
      asc.kp_sub_lord ||
      cusps["1"]?.sub_lord ||
      cusps[1]?.sub_lord ||
      "Unknown";

    const questionCusp =
      prashnaResult.question_cusp ||
      insights.question_cusp ||
      (targetHouse
        ? `House ${targetHouse}${intentLabel ? ` (${intentLabel.replace(/_/g, " ")})` : ""}`
        : "11th House (Fulfillment) / 7th (Partnership)");
    const questionCuspSubLord =
      domainPromise?.sub_lord ||
      prashnaResult.question_cusp_sub_lord ||
      insights.question_cusp_sub_lord ||
      (targetHouse ? cusps[String(targetHouse)]?.sub_lord || cusps[targetHouse]?.sub_lord : undefined) ||
      cusps["11"]?.sub_lord ||
      cusps[11]?.sub_lord ||
      cusps["7"]?.sub_lord ||
      cusps[7]?.sub_lord ||
      "Unknown";

    const moonHouse =
      prashnaResult.moon_house ??
      insights.moon_house_placement ??
      moon.house_kp ??
      moon.house_vedic ??
      moon.house ??
      "—";
    const moonNakshatra =
      prashnaResult.moon_nakshatra ||
      insights.moon_nakshatra ||
      moon.nakshatra ||
      rulingPlanets?.moon_star_lord ||
      "Unknown";
    const moonSign = moon.sign || "Unknown";

    const rawVerdict =
      prashnaResult.yes_no_verdict ?? insights.yes_no_verdict ?? null;

    let verdictLabel = "";
    let verdictSummary = "";

    if (typeof rawVerdict === "string" && rawVerdict.trim()) {
      verdictLabel = rawVerdict;
    } else if (rawVerdict && typeof rawVerdict === "object") {
      verdictLabel =
        rawVerdict.verdict || rawVerdict.label || "HORARY SIGNAL COMPUTED";
      verdictSummary = rawVerdict.summary || "";
    } else {
      const uniqueRps = rulingPlanets?.unique_ruling_planets || [];
      const ascAligned = uniqueRps.includes(ascSubLord);
      const cuspAligned = uniqueRps.includes(questionCuspSubLord);
      if (ascAligned && cuspAligned) {
        verdictLabel = "YES · STRONG KP ALIGNMENT";
        verdictSummary = `Both Ascendant Sub-Lord (${ascSubLord}) and Cusp Sub-Lord (${questionCuspSubLord}) appear among the active 5 Ruling Planets.`;
      } else if (ascAligned || cuspAligned) {
        verdictLabel = "FAVORABLE WITH EFFORT";
        verdictSummary = `One primary horary sub-lord aligns with the moment's Ruling Planets; timing improves when ${
          uniqueRps[0] || "the Lagna lord"
        } activates.`;
      } else {
        verdictLabel = "MIXED / DELAY INDICATED";
        verdictSummary =
          "Horary sub-lords diverge from the immediate Ruling Planets. Pause for clearer transit confirmation.";
      }
    }

    const reasoningList =
      prashnaResult.reasoning || insights.reasoning || [];

    const promiseText =
      domainPromise?.reading ||
      prashnaResult.promise ||
      insights.promise ||
      verdictSummary ||
      "Analyze whether the Ascendant Sub-Lord and Question-Cusp Sub-Lord signify supportive houses (2, 6, 10, 11) in the live chart.";

    const timingNote =
      prashnaResult.timing_note ||
      insights.timing_note ||
      insights.note ||
      "Events fructify when the Moon and Dasha/Transits conjoin the active KP Ruling Planets.";

    return {
      ascSign,
      ascStarLord,
      ascSubLord,
      questionCusp,
      questionCuspSubLord,
      domainIsPromised: domainPromise?.is_promised,
      domainSignifies: domainPromise?.signifies_houses || [],
      reasoningList,
      moonHouse,
      moonNakshatra,
      moonSign,
      verdictLabel,
      promiseText,
      timingNote,
      cusps,
    };
  }, [prashnaResult, rulingPlanets]);

  const rulingSlots = useMemo(() => {
    if (!rulingPlanets) return [];
    const list = [
      { key: "Day Lord", planet: rulingPlanets.day_lord },
      { key: "Moon Sign Lord", planet: rulingPlanets.moon_sign_lord },
      { key: "Moon Star Lord", planet: rulingPlanets.moon_star_lord },
      { key: "Lagna Sign Lord", planet: rulingPlanets.lagna_sign_lord },
      { key: "Lagna Star Lord", planet: rulingPlanets.lagna_star_lord },
    ];
    const counts: Record<string, number> = {};
    list.forEach((item) => {
      counts[item.planet] = (counts[item.planet] || 0) + 1;
    });
    return list.map((item) => ({
      ...item,
      count: counts[item.planet] || 1,
    }));
  }, [rulingPlanets]);

  return (
    <main className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] flex flex-col">
      <OsNavbar currentPath="/prashna" pageLabel="astro-naught.os/prashna" />

      <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Workstation Header Banner */}
        <OsWindow
          title="PRASHNA-HORARY-WORKSTATION.KP"
          badge="LIVE MOMENT + 5 RULING PLANETS"
          variant="cobalt"
          stacked
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-white" />
                Prashna Horary Kundali &amp; KP Ruling Planets
              </h1>
              <p className="font-mono text-xs text-white/85 max-w-2xl">
                Cast an instant chart for the exact moment of your question. No
                birth time required — uses KP Placidus cusps and the 5 Ruling
                Planets at query coordinates.
              </p>
            </div>

            <div className="bg-[#002B6B] border-[1.5px] border-white/80 px-3.5 py-2 shrink-0">
              <span className="block font-mono text-[10px] uppercase text-white/70">
                Live Ephemeris Clock
              </span>
              <span className="font-mono text-xs sm:text-sm font-extrabold text-white">
                {utcClock}
              </span>
            </div>
          </div>
        </OsWindow>

        {/* Two-Column Retro-OS Workstation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Horary Question & Location Input */}
          <div className="lg:col-span-5 space-y-6">
            <OsWindow
              title="PRASHNA-QUERY.INPUT"
              badge="STEP 01"
              variant="white"
              stacked
            >
              <form onSubmit={handleCastPrashna} className="space-y-5">
                <div>
                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-[#003F91]" />
                    Horary Question
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={500}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Will this partnership or venture succeed?"
                    className="w-full bg-white border-[1.5px] border-[#0D1117] p-3 font-sans text-sm text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003F91]"
                  />
                </div>

                {/* Location Picker (placed above preset pills & submit for clean dropdown headroom) */}
                <div className="pt-2 border-t-[1.5px] border-[#E2E6EE]">
                  <LocationPicker
                    latitude={latitude}
                    longitude={longitude}
                    initialQuery={locationLabel}
                    label="Query Location (Horary Coordinates)"
                    onChange={(lat, lon, displayName) => {
                      setLatitude(lat);
                      setLongitude(lon);
                      if (displayName) setLocationLabel(displayName);
                    }}
                  />
                </div>

                {/* Quick Preset Horary Questions */}
                <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-3 space-y-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#003F91] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Quick Preset Questions
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {PRESET_QUESTIONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuestion(preset)}
                        className={`text-left px-2.5 py-1.5 border font-mono text-[11px] cursor-pointer transition-colors ${
                          question === preset
                            ? "bg-[#003F91] text-white border-[#0D1117] font-bold"
                            : "bg-white text-[#0D1117] border-[#0D1117]/40 hover:border-[#0D1117] hover:bg-[#E8EFFA]"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <div className="bg-[#FFF5F5] border-[1.5px] border-[#C82333] p-3 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#C82333] shrink-0 mt-0.5" />
                    <p className="font-mono text-xs font-bold text-[#C82333]">
                      {error}
                    </p>
                  </div>
                )}

                <OsButton
                  type="submit"
                  variant="cobalt"
                  size="lg"
                  disabled={isCasting}
                  className="w-full"
                >
                  {isCasting
                    ? "Casting Live Horary Chart..."
                    : "Cast Prashna Chart →"}
                </OsButton>
              </form>
            </OsWindow>
          </div>

          {/* RIGHT COLUMN: Verdict, NorthIndianChart, and 5 Ruling Planets */}
          <div className="lg:col-span-7 space-y-6">
            {!prashnaResult && !isCasting && (
              <OsWindow
                title="HORARY-OUTPUT.STANDBY"
                badge="AWAITING CAST"
                variant="grid"
                stacked
              >
                <div className="py-10 px-4 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto bg-white border-[1.5px] border-[#0D1117] shadow-[3px_3px_0px_#0D1117] flex items-center justify-center">
                    <Crosshair className="w-7 h-7 text-[#003F91]" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="font-mono text-sm font-extrabold uppercase tracking-wider text-[#0D1117]">
                      Horary Telemetry Ready
                    </h2>
                    <p className="text-sm text-[#0D1117]/75 leading-relaxed">
                      Enter your question and confirm the query location, then press{" "}
                      <span className="font-mono font-bold text-[#003F91]">
                        Cast Prashna Chart
                      </span>{" "}
                      to generate the live moment North Indian Kundali and the 5
                      KP Ruling Planets matrix.
                    </p>
                  </div>
                </div>
              </OsWindow>
            )}

            {isCasting && (
              <OsWindow
                title="HORARY-ENGINE.COMPUTING"
                badge="PARALLEL RPC"
                variant="cobalt"
                stacked
              >
                <div className="py-12 flex flex-col items-center gap-3 text-center">
                  <div className="w-10 h-10 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-white">
                    Computing Prashna Lagna &amp; 5 KP Ruling Planets...
                  </p>
                </div>
              </OsWindow>
            )}

            {prashnaResult && horaryTelemetry && !isCasting && (
              <>
                {/* 1. Horary Verdict Window */}
                <OsWindow
                  title="HORARY-VERDICT.KP"
                  badge={prashnaResult.timestamp || "LIVE CAST"}
                  variant="white"
                  stacked
                >
                  <div className="space-y-4">
                    {/* Querent Question Banner */}
                    {prashnaResult.question && (
                      <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] px-3.5 py-2.5">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] block">
                          Querent Inquiry
                        </span>
                        <p className="text-sm font-semibold text-[#0D1117] mt-0.5">
                          &ldquo;{prashnaResult.question}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* YES / NO Verdict Banner */}
                    {(() => {
                      const style = getVerdictBannerStyle(
                        horaryTelemetry.verdictLabel
                      );
                      return (
                        <div
                          className={`p-4 border-[1.5px] shadow-[3px_3px_0px_#0D1117] flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${style.bg}`}
                        >
                          <div>
                            <span className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-85 block">
                              {style.badge}
                            </span>
                            <h2 className="font-mono text-xl sm:text-2xl font-black tracking-tight mt-0.5">
                              {horaryTelemetry.verdictLabel}
                            </h2>
                          </div>
                          <CheckCircle2 className="w-8 h-8 shrink-0 opacity-90" />
                        </div>
                      );
                    })()}

                    {/* Horary Diagnostics Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-white border-[1.5px] border-[#0D1117] p-3">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] flex items-center gap-1">
                          <Compass className="w-3.5 h-3.5" />
                          Ascendant Star / Sub-Lord
                        </span>
                        <p className="font-mono text-sm font-extrabold text-[#0D1117] mt-1">
                          {horaryTelemetry.ascSign} Lagna
                        </p>
                        <p className="font-mono text-xs text-slate-600 mt-0.5">
                          Star:{" "}
                          <span className="font-bold text-[#0D1117]">
                            {horaryTelemetry.ascStarLord}
                          </span>{" "}
                          · Sub:{" "}
                          <span className="font-bold text-[#003F91]">
                            {horaryTelemetry.ascSubLord}
                          </span>
                        </p>
                      </div>

                      <div className="bg-white border-[1.5px] border-[#0D1117] p-3">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] flex items-center gap-1">
                          <Moon className="w-3.5 h-3.5" />
                          Moon House &amp; Nakshatra
                        </span>
                        <p className="font-mono text-sm font-extrabold text-[#0D1117] mt-1">
                          House {horaryTelemetry.moonHouse} ({horaryTelemetry.moonSign})
                        </p>
                        <p className="font-mono text-xs text-slate-600 mt-0.5">
                          Nakshatra / Star:{" "}
                          <span className="font-bold text-[#003F91]">
                            {horaryTelemetry.moonNakshatra}
                          </span>
                        </p>
                      </div>

                      <div className="sm:col-span-2 bg-[#E8EFFA] border-[1.5px] border-[#003F91] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] block">
                            Question-Cusp Sub-Lord Promise ({horaryTelemetry.questionCusp})
                          </span>
                          {horaryTelemetry.domainIsPromised !== undefined && (
                            <span
                              className={`px-2 py-0.5 border border-[#0D1117] font-mono text-[10px] font-black uppercase ${
                                horaryTelemetry.domainIsPromised
                                  ? "bg-[#0E8A5F] text-white"
                                  : "bg-[#C82333] text-white"
                              }`}
                            >
                              {horaryTelemetry.domainIsPromised ? "PROMISED" : "OBSTRUCTED"}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs font-extrabold text-[#0D1117] mt-1">
                          Primary Cusp Sub-Lord: {horaryTelemetry.questionCuspSubLord}
                          {horaryTelemetry.domainSignifies.length > 0 && (
                            <span className="ml-2 text-[#003F91]">
                              (Signifies Houses: {horaryTelemetry.domainSignifies.join(", ")})
                            </span>
                          )}
                        </p>
                        <p className="text-xs sm:text-sm text-[#0D1117] mt-1 leading-relaxed">
                          {horaryTelemetry.promiseText}
                        </p>
                        {horaryTelemetry.reasoningList.length > 0 && (
                          <ul className="mt-2 pt-2 border-t border-[#003F91]/25 space-y-1">
                            {horaryTelemetry.reasoningList.map((item, idx) => (
                              <li
                                key={idx}
                                className="font-mono text-[11px] text-[#0D1117] flex items-start gap-1.5"
                              >
                                <span className="text-[#003F91] font-black">•</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="sm:col-span-2 bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-3">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#0D1117]/70 block">
                          Horary Timing &amp; Execution Note
                        </span>
                        <p className="text-xs sm:text-sm text-[#0D1117] mt-1 leading-relaxed">
                          {horaryTelemetry.timingNote}
                        </p>
                      </div>
                    </div>
                  </div>
                </OsWindow>

                {/* 2. 5 KP Ruling Planets Matrix */}
                {rulingPlanets && (
                  <OsWindow
                    title="KP-5-RULING-PLANETS.MATRIX"
                    badge="TIMING FILTER"
                    variant="cobalt"
                    stacked
                  >
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-5 border-t-[1.5px] border-l-[1.5px] border-[#0D1117]">
                        {rulingSlots.map((slot) => {
                          const isRepeated = slot.count > 1;
                          return (
                            <div
                              key={slot.key}
                              className={`p-3 border-r-[1.5px] border-b-[1.5px] border-[#0D1117] flex flex-col justify-between gap-2 ${
                                isRepeated
                                  ? "bg-[#002B6B] text-white"
                                  : "bg-white text-[#0D1117]"
                              }`}
                            >
                              <span
                                className={`font-mono text-[10px] uppercase font-bold leading-tight ${
                                  isRepeated ? "text-white/80" : "text-slate-500"
                                }`}
                              >
                                {slot.key}
                              </span>
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-sm font-black">
                                  {slot.planet}
                                </span>
                                {isRepeated && (
                                  <span className="px-1.5 py-0.5 bg-white text-[#003F91] font-mono text-[9px] font-black border border-[#0D1117]">
                                    ×{slot.count}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Unique Ruling Planets Badges */}
                      <div className="bg-white text-[#0D1117] border-[1.5px] border-[#0D1117] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Star className="w-4 h-4 text-[#003F91]" />
                          <span className="font-mono text-xs font-extrabold uppercase text-[#003F91]">
                            Unique Ruling Planets
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(rulingPlanets.unique_ruling_planets || []).map(
                            (planet) => (
                              <span
                                key={planet}
                                className="px-3 py-1 bg-[#00429D] text-white border-[1.5px] border-[#0D1117] shadow-[2px_2px_0px_#0D1117] font-mono text-xs font-bold uppercase"
                              >
                                {planet}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </OsWindow>
                )}

                {/* 3. Live Moment NorthIndianChart */}
                {prashnaHouses.length > 0 && (
                  <OsWindow
                    title="PRASHNA-KUNDALI-MOMENT.D1"
                    badge="KP PLACIDUS"
                    variant="white"
                    stacked
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      <div className="md:col-span-7 flex justify-center">
                        <NorthIndianChart
                          houses={prashnaHouses}
                          title={`Prashna Lagna · ${horaryTelemetry.ascSign}`}
                          className="w-full"
                        />
                      </div>

                      <div className="md:col-span-5 space-y-3">
                        <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-3">
                          <h3 className="font-mono text-xs font-extrabold uppercase text-[#003F91] mb-2">
                            Key KP Horary Cusps
                          </h3>
                          <div className="space-y-1.5 font-mono text-xs">
                            {[1, 7, 10, 11].map((hNum) => {
                              const cusp =
                                horaryTelemetry.cusps[String(hNum)] ||
                                horaryTelemetry.cusps[hNum];
                              return (
                                <div
                                  key={hNum}
                                  className="flex items-center justify-between bg-white border border-[#0D1117] px-2.5 py-1.5"
                                >
                                  <span className="font-bold text-[#0D1117]">
                                    Cusp {hNum}
                                  </span>
                                  <span className="text-[#003F91] font-bold">
                                    {cusp
                                      ? `${cusp.sign || ""} · Sub: ${
                                          cusp.sub_lord || "—"
                                        }`
                                      : "—"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                          Coordinates: {latitude.toFixed(4)}°,{" "}
                          {longitude.toFixed(4)}°
                        </p>
                      </div>
                    </div>
                  </OsWindow>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
