"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Activity,
  Gem,
  Music,
  Sun,
  ShieldAlert,
  BookOpen,
  Eye,
  Globe,
  TrendingUp,
  Hash,
  Star,
  Compass,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { apiPost, toBirthDataPayload } from "@/lib/api";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import { BiorhythmChart, BiorhythmData } from "@/components/ui/BiorhythmChart";
import {
  AstroCartographyMap,
  AstroCartographyData,
} from "@/components/ui/AstroCartographyMap";
import {
  SadeSatiTrackerPanel,
  SadeSatiTrackerData,
} from "@/components/ui/DailyTransitWidget";
import { cn } from "@/lib/utils";

interface GemstoneRecommendation {
  gemstone: string;
  planet: string;
  substitute?: string;
  weight_ratti?: string;
  metal?: string;
  finger?: string;
  wearing_day?: string;
  reason?: string;
}

interface AvoidGemstone {
  planet: string;
  gemstone: string;
  reason: string;
}

interface RudrakshaRecommendation {
  mukhi: string;
  planet: string;
  deity: string;
  benefit: string;
  reason?: string;
}

interface MantraRecommendation {
  planet: string;
  reason?: string;
  beej_mantra?: string;
  vedic_mantra?: string;
  deity?: string;
  japa_count?: number;
  best_day?: string;
}

interface BlockedChakraItem {
  planet: string;
  reason: string;
  blocked_chakra: string;
  focus_area?: string;
  remedy_yoga: string;
  seed_mantra: string;
}

interface StrongChakraItem {
  planet: string;
  strong_chakra: string;
}

interface LalKitabRemedy {
  planet: string;
  house?: number;
  lal_kitab_remedy: string;
}

interface UnfinishedBusinessItem {
  planet?: string;
  insight: string;
}

interface JaiminiKarakaEntry {
  planet: string;
  degree?: number;
}

interface FixedStarConjunction {
  star: string;
  planet: string;
  myth: string;
  significance: string;
  orb: number;
}

interface DeepInsightsChartData {
  biorhythms?: BiorhythmData;
  remedies?: {
    ascendant_sign?: string;
    lagna_lord?: string;
    summary?: string;
    gemstones?: {
      primary_gemstone?: GemstoneRecommendation;
      secondary_gemstone?: GemstoneRecommendation;
      avoid_gemstones?: AvoidGemstone[];
    };
    rudraksha?: RudrakshaRecommendation[];
    mantras?: MantraRecommendation[];
  };
  chakras?: {
    blocked_chakras?: BlockedChakraItem[];
    strong_chakras?: StrongChakraItem[];
  };
  sade_sati_tracker?: SadeSatiTrackerData;
  lal_kitab_remedies?: LalKitabRemedy[];
  karmic_debts?: {
    past_life_mastery: string;
    current_life_obsession: string;
    unfinished_business?: UnfinishedBusinessItem[];
  };
  astro_cartography?: AstroCartographyData;
  varshphal?: {
    target_year?: number;
    age_in_target_year: number;
    muntha_sign: string;
    muntha_house: number;
    yearly_theme: string;
  };
  progressed_chart?: {
    current_age: number;
    progressed_date_utc: string;
    insight: string;
  };
  financial?: {
    wealth_house_sign: string;
    wealth_lord: string;
    wealth_house_occupants?: string[];
    accumulation_style: string;
    gains_house_sign: string;
    gains_lord: string;
    gains_house_occupants?: string[];
    income_style: string;
    strategy_note?: string;
  };
  numerology?: {
    radical_number: number;
    radical_interpretation: string;
    destiny_number: number;
    destiny_interpretation: string;
    name_number: number;
    name_interpretation: string;
  };
  namakaran?: {
    nakshatra: string;
    pada: number;
    exact_syllable: string;
    all_nakshatra_syllables?: string[];
    recommendation: string;
  };
  jaimini_karakas?: Record<string, JaiminiKarakaEntry>;
  asteroids?: {
    shadow_reading?: {
      wound: string;
      healing: string;
    };
    fixed_star_conjunctions?: FixedStarConjunction[];
  };
}

interface InsightsTransitData {
  sade_sati_tracker?: SadeSatiTrackerData;
  insights?: Array<{
    planet: string;
    sade_sati?: SadeSatiTrackerData;
  }>;
}

const SECTION_ANCHORS = [
  { id: "biorhythms", label: "Biorhythms" },
  { id: "remedies", label: "Gemstones & Rudraksha" },
  { id: "mantras", label: "Mantras" },
  { id: "chakras", label: "Chakras" },
  { id: "sade-sati", label: "Sade Sati" },
  { id: "lalkitab", label: "Lal Kitab" },
  { id: "karma", label: "Karmic Debts" },
  { id: "cartography", label: "Astro-Cartography" },
  { id: "varshphal", label: "Varshphal & Progressed" },
  { id: "financial", label: "Financial" },
  { id: "numerology", label: "Numerology & Namakaran" },
  { id: "jaimini", label: "Jaimini & Fixed Stars" },
];

function GemstoneCard({
  title,
  badge,
  entry,
  accentClass,
}: {
  title: string;
  badge: string;
  entry: GemstoneRecommendation | undefined;
  accentClass: string;
}) {
  if (!entry) return null;
  return (
    <div className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] flex flex-col">
      <div
        className={cn(
          "px-3.5 py-2 border-b-[1.5px] border-[#0D1117] flex items-center justify-between gap-2",
          accentClass
        )}
      >
        <span className="font-mono text-xs font-extrabold uppercase tracking-wider">
          {title}
        </span>
        <span className="px-2 py-0.5 bg-white text-[#0D1117] border border-[#0D1117] font-mono text-[10px] font-bold uppercase">
          {badge}
        </span>
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
            <h3 className="text-lg font-extrabold text-[#0D1117]">
              {entry.gemstone}
            </h3>
            {entry.substitute && (
              <span className="font-mono text-[11px] text-[#4A5568]">
                Alt: <strong>{entry.substitute}</strong>
              </span>
            )}
          </div>
          {entry.reason && (
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              {entry.reason}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E6EE] font-mono text-[11px]">
          <div className="p-2 bg-[#F5F6F8] border border-[#0D1117]">
            <span className="text-[9px] text-[#4A5568] uppercase block">
              WEIGHT
            </span>
            <strong className="text-[#0D1117]">{entry.weight_ratti || "—"}</strong>
          </div>
          <div className="p-2 bg-[#F5F6F8] border border-[#0D1117]">
            <span className="text-[9px] text-[#4A5568] uppercase block">
              METAL
            </span>
            <strong className="text-[#0D1117]">{entry.metal || "—"}</strong>
          </div>
          <div className="p-2 bg-[#F5F6F8] border border-[#0D1117]">
            <span className="text-[9px] text-[#4A5568] uppercase block">
              FINGER
            </span>
            <strong className="text-[#0D1117]">{entry.finger || "—"}</strong>
          </div>
          <div className="p-2 bg-[#E8EFFA] border border-[#0D1117]">
            <span className="text-[9px] text-[#003F91] uppercase block">
              WEARING DAY
            </span>
            <strong className="text-[#003F91]">{entry.wearing_day || "—"}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  const { primaryProfile, isHydrated } = useUser();
  const [chart, setChart] = useState<DeepInsightsChartData | null>(null);
  const [transits, setTransits] = useState<InsightsTransitData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    if (!primaryProfile) return;
    setIsLoading(true);
    setError(null);
    const payload = toBirthDataPayload(primaryProfile);

    try {
      const [chartRes, transitsRes] = await Promise.allSettled([
        apiPost<DeepInsightsChartData>("/api/v1/chart", payload),
        apiPost<InsightsTransitData>("/api/v1/transits", { person: payload }),
      ]);

      if (chartRes.status === "fulfilled") {
        setChart(chartRes.value);
      } else {
        setError(
          chartRes.reason?.message || "Failed to load deep insights chart data."
        );
      }

      if (transitsRes.status === "fulfilled") {
        setTransits(transitsRes.value);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error loading deep insights."
      );
    } finally {
      setIsLoading(false);
    }
  }, [primaryProfile]);

  useEffect(() => {
    if (isHydrated && primaryProfile) {
      fetchInsights();
    }
  }, [isHydrated, primaryProfile, fetchInsights]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]">
        <OsNavbar currentPath="/insights" pageLabel="astro-naught.os/insights" />
        <div className="max-w-3xl mx-auto px-4 py-20">
          <OsWindow title="DEEP_INSIGHTS_BOOT.EXE" badge="LOADING" variant="white">
            <div className="py-10 text-center font-mono text-xs font-bold uppercase tracking-wider text-[#003F91] animate-pulse">
              LOADING DEEP INSIGHTS CONSOLE...
            </div>
          </OsWindow>
        </div>
      </div>
    );
  }

  if (!primaryProfile) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]">
        <OsNavbar currentPath="/insights" pageLabel="astro-naught.os/insights" />
        <div className="max-w-2xl mx-auto px-4 py-16">
          <OsWindow
            title="PROFILE_REQUIRED.SYS"
            badge="NO ACTIVE CHART"
            variant="white"
            stacked
          >
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 mx-auto border-[1.5px] border-[#0D1117] bg-[#E8EFFA] flex items-center justify-center shadow-[3px_3px_0px_#0D1117]">
                <Compass className="w-8 h-8 text-[#003F91]" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0D1117]">
                  No Primary Birth Profile Loaded
                </h1>
                <p className="text-sm text-[#4A5568] max-w-md mx-auto">
                  Compute your natal chart on the Launchpad first so Deep
                  Insights can synthesize your Biorhythms, Remedies, Sade Sati,
                  Astro-Cartography, and Jaimini Karakas.
                </p>
              </div>
              <Link href="/">
                <OsButton variant="primary" size="lg">
                  Go to Launchpad <ArrowRight className="w-4 h-4" />
                </OsButton>
              </Link>
            </div>
          </OsWindow>
        </div>
      </div>
    );
  }

  const sadeSatiTracker =
    chart?.sade_sati_tracker ||
    transits?.sade_sati_tracker ||
    transits?.insights?.find((i) => i.planet === "Saturn")?.sade_sati ||
    null;

  const remedies = chart?.remedies || null;
  const gemstones = remedies?.gemstones || null;
  const rudrakshaList = Array.isArray(remedies?.rudraksha)
    ? remedies.rudraksha
    : [];
  const mantrasList = Array.isArray(remedies?.mantras)
    ? remedies.mantras
    : [];

  return (
    <main className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] pb-24">
      <OsNavbar currentPath="/insights" pageLabel="astro-naught.os/insights" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Console Header Banner */}
        <OsWindow
          title="DEEP_INSIGHTS_CONSOLE.EXE"
          badge={`${String(primaryProfile.name || "SEEKER").toUpperCase()} · ${(
            primaryProfile.ayanamsa_type || "KP"
          ).toUpperCase()}`}
          variant="cobalt"
          stacked
          headerRight={
            <button
              type="button"
              onClick={fetchInsights}
              disabled={isLoading}
              className="px-2.5 py-0.5 bg-white text-[#003F91] border border-[#0D1117] font-mono text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer hover:bg-[#E8EFFA] disabled:opacity-50"
            >
              <RefreshCw
                className={cn("w-3 h-3", isLoading && "animate-spin")}
              />
              RECOMPUTE
            </button>
          }
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-white" />
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Deep Cosmic &amp; Vedic Telemetry
                </h1>
              </div>
              <p className="text-sm text-white/90 max-w-3xl leading-relaxed">
                Full deterministic deep-dive across 30-day Biorhythms,
                Gemstones, Rudraksha, Mantras, Chakras, Sade Sati, Lal Kitab,
                Karmic Nodes, Astro-Cartography, Varshphal, Wealth, Numerology,
                and Jaimini Soul Karakas.
              </p>
            </div>
            <Link href="/dashboard" className="shrink-0">
              <OsButton variant="secondary" size="sm">
                ← Back to Dashboard
              </OsButton>
            </Link>
          </div>
        </OsWindow>

        {/* Quick Section Anchor Bar */}
        <div className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] p-2.5 sticky top-[96px] z-40">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] px-2 shrink-0">
              JUMP_TO:
            </span>
            {SECTION_ANCHORS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="px-2.5 py-1 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#003F91] hover:text-white font-mono text-[11px] font-bold uppercase whitespace-nowrap transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>

        {/* Loading / Error State */}
        {isLoading && !chart ? (
          <div className="space-y-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-48 border-[1.5px] border-[#0D1117] bg-white animate-pulse shadow-[4px_4px_0px_#0D1117]"
              />
            ))}
          </div>
        ) : error && !chart ? (
          <OsWindow title="COMPUTATION_ERROR.LOG" badge="RETRY" variant="white">
            <div className="p-4 border-[1.5px] border-[#C82333] bg-[#FDECEC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-sm font-medium text-[#0D1117]">{error}</p>
              <OsButton variant="danger" size="sm" onClick={fetchInsights}>
                Retry Deep Insights
              </OsButton>
            </div>
          </OsWindow>
        ) : chart ? (
          <div className="space-y-8">
            {/* 1. 30-Day Biorhythm Chart + Cycle Cards */}
            {chart.biorhythms && (
              <section id="biorhythms" className="scroll-mt-40">
                <OsWindow
                  title="BIORHYTHMS_30D_SINE_PLOT.SYS"
                  badge={`TARGET: ${chart.biorhythms.target_date || "TODAY"}`}
                  variant="white"
                  stacked
                  showScrollbar
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="w-5 h-5 text-[#0E8A5F]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      30-Day Biorhythm Cycles
                    </h2>
                  </div>
                  <BiorhythmChart biorhythms={chart.biorhythms} />
                </OsWindow>
              </section>
            )}

            {/* 2. Gemstones & Rudraksha Recommendations */}
            <section id="remedies" className="scroll-mt-40">
              <OsWindow
                title="VEDIC_GEMSTONES_AND_RUDRAKSHA.SYS"
                badge={
                  remedies?.ascendant_sign
                    ? `${remedies.ascendant_sign.toUpperCase()} LAGNA`
                    : "REMEDIAL RATNA"
                }
                variant="white"
                stacked
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Gem className="w-5 h-5 text-[#003F91]" />
                      <h2 className="text-xl font-extrabold text-[#0D1117]">
                        Gemstones &amp; Rudraksha Recommendations
                      </h2>
                    </div>
                    {remedies?.lagna_lord && (
                      <span className="px-2.5 py-1 bg-[#E8EFFA] border border-[#0D1117] font-mono text-[11px] font-bold uppercase text-[#003F91]">
                        LAGNA LORD: {remedies.lagna_lord}
                      </span>
                    )}
                  </div>

                  {remedies ? (
                    <>
                      {remedies.summary && (
                        <div className="p-3.5 bg-[#E8EFFA] border-[1.5px] border-[#0D1117] text-sm text-[#0D1117] leading-relaxed">
                          {remedies.summary}
                        </div>
                      )}

                      {gemstones && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <GemstoneCard
                            title="Primary Life Gemstone"
                            badge={
                              gemstones.primary_gemstone?.planet || "PRIMARY"
                            }
                            entry={gemstones.primary_gemstone}
                            accentClass="bg-[#003F91] text-white"
                          />
                          <GemstoneCard
                            title="Secondary Fortune Gemstone"
                            badge={
                              gemstones.secondary_gemstone?.planet ||
                              "SECONDARY"
                            }
                            entry={gemstones.secondary_gemstone}
                            accentClass="bg-[#0E8A5F] text-white"
                          />
                        </div>
                      )}

                      {Array.isArray(gemstones?.avoid_gemstones) &&
                        gemstones.avoid_gemstones.length > 0 && (
                          <div className="p-4 border-[1.5px] border-[#C82333] bg-[#FDECEC] space-y-2">
                            <p className="font-mono text-xs font-bold uppercase text-[#C82333] flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4" /> GEMSTONES TO
                              AVOID (DUSTHANA RULERS)
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {gemstones.avoid_gemstones.map(
                                (avoid, idx) => (
                                  <div
                                    key={idx}
                                    className="p-3 bg-white border border-[#C82333] text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between font-mono font-bold text-[#C82333]">
                                      <span>{avoid.gemstone}</span>
                                      <span>({avoid.planet})</span>
                                    </div>
                                    <p className="text-[#334155]">
                                      {avoid.reason}
                                    </p>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {/* Rudraksha Grid */}
                      {rudrakshaList.length > 0 && (
                        <div className="space-y-3 pt-2">
                          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
                            RECOMMENDED RUDRAKSHA BEADS ({rudrakshaList.length})
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {rudrakshaList.map((rud, idx) => (
                              <div
                                key={idx}
                                className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 shadow-[3px_3px_0px_#0D1117] flex flex-col justify-between gap-2.5"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="px-2 py-0.5 bg-[#C97A00] text-white border border-[#0D1117] font-mono text-xs font-extrabold uppercase">
                                      {rud.mukhi}
                                    </span>
                                    <span className="font-mono text-[10px] font-bold uppercase text-[#003F91]">
                                      {rud.planet}
                                    </span>
                                  </div>
                                  <p className="font-mono text-xs font-bold text-[#0D1117]">
                                    Deity: {rud.deity}
                                  </p>
                                  <p className="text-xs text-[#334155] leading-relaxed">
                                    {rud.benefit}
                                  </p>
                                </div>
                                {rud.reason && (
                                  <p className="text-[11px] font-mono text-[#003F91] border-t border-[#CBD5E1] pt-2">
                                    {rud.reason}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-4 border border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568]">
                      Gemstone &amp; Rudraksha remedial payload was not included
                      in this `/api/v1/chart` response. Ensure the latest
                      `RemedyEngine` is attached to `/api/v1/chart`.
                    </div>
                  )}
                </div>
              </OsWindow>
            </section>

            {/* 3. Personalized Mantras & Sadhana */}
            <section id="mantras" className="scroll-mt-40">
              <OsWindow
                title="PERSONALIZED_MANTRAS_SADHANA.SYS"
                badge={`${mantrasList.length} MANTRAS`}
                variant="white"
                stacked
              >
                <div className="flex items-center gap-2 mb-4">
                  <Music className="w-5 h-5 text-[#003F91]" />
                  <h2 className="text-xl font-extrabold text-[#0D1117]">
                    Personalized Mantras &amp; Sadhana
                  </h2>
                </div>

                {mantrasList.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mantrasList.map((m, idx) => (
                      <div
                        key={idx}
                        className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] flex flex-col"
                      >
                        <div className="px-3.5 py-2 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-[#003F91] text-white font-mono text-[11px] font-bold uppercase">
                              {m.planet}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#0D1117]">
                              {m.deity}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <span className="px-2 py-0.5 bg-[#FEF4E4] text-[#C97A00] border border-[#C97A00] font-bold uppercase">
                              {m.best_day}
                            </span>
                            {m.japa_count && (
                              <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-bold text-[#0D1117]">
                                {Number(m.japa_count).toLocaleString()} JAPA
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 space-y-3">
                          {m.beej_mantra && (
                            <div className="p-3 bg-[#E8EFFA] border border-[#0D1117]">
                              <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] block mb-1">
                                BEEJ MANTRA (108X DAILY)
                              </span>
                              <p className="font-mono text-sm font-bold text-[#0D1117]">
                                {m.beej_mantra}
                              </p>
                            </div>
                          )}

                          {m.vedic_mantra && (
                            <div className="p-3 bg-[#F5F6F8] border border-[#CBD5E1]">
                              <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] block mb-1">
                                VEDIC MANTRA
                              </span>
                              <p className="text-xs italic text-[#0D1117]">
                                {m.vedic_mantra}
                              </p>
                            </div>
                          )}

                          {m.reason && (
                            <p className="text-xs text-[#4A5568]">
                              {m.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568]">
                    No personalized mantra schedule returned in payload.
                  </div>
                )}
              </OsWindow>
            </section>

            {/* 4. Chakra Alignment */}
            {chart.chakras && (
              <section id="chakras" className="scroll-mt-40">
                <OsWindow
                  title="CHAKRA_ALIGNMENT_DIAGNOSTIC.SYS"
                  badge={`${chart.chakras.blocked_chakras?.length || 0} BLOCKED · ${
                    chart.chakras.strong_chakras?.length || 0
                  } ALIGNED`}
                  variant="white"
                  stacked
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Sun className="w-5 h-5 text-[#C97A00]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Energetic Chakra Alignment
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {Array.isArray(chart.chakras.blocked_chakras) &&
                    chart.chakras.blocked_chakras.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {chart.chakras.blocked_chakras.map(
                          (chakra, idx) => (
                            <div
                              key={idx}
                              className="border-[1.5px] border-[#C97A00] bg-[#FEF4E4] p-4 shadow-[3px_3px_0px_#0D1117] space-y-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="font-mono text-sm font-extrabold text-[#0D1117] uppercase">
                                    {chakra.blocked_chakra}
                                  </h3>
                                  <p className="font-mono text-[11px] text-[#C97A00] font-bold mt-0.5">
                                    AFFLICTED BY {chakra.planet} ·{" "}
                                    {chakra.reason}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 bg-[#C82333] text-white border border-[#0D1117] font-mono text-[10px] font-bold uppercase">
                                  BLOCKED
                                </span>
                              </div>

                              {chakra.focus_area && (
                                <p className="text-xs text-[#334155]">
                                  <strong>Focus:</strong> {chakra.focus_area}
                                </p>
                              )}

                              <div className="pt-2.5 border-t border-[#C97A00]/40 grid grid-cols-2 gap-2 font-mono text-xs">
                                <div className="p-2 bg-white border border-[#0D1117]">
                                  <span className="text-[9px] text-[#4A5568] block uppercase">
                                    YOGA POSE
                                  </span>
                                  <strong className="text-[#0D1117]">
                                    {chakra.remedy_yoga}
                                  </strong>
                                </div>
                                <div className="p-2 bg-white border border-[#0D1117]">
                                  <span className="text-[9px] text-[#4A5568] block uppercase">
                                    SEED MANTRA
                                  </span>
                                  <strong className="text-[#003F91]">
                                    {chakra.seed_mantra}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <div className="p-4 border-[1.5px] border-[#0E8A5F] bg-[#E7F6F0] flex items-center gap-3 text-sm text-[#0D1117]">
                        <CheckCircle2 className="w-5 h-5 text-[#0E8A5F] shrink-0" />
                        <span>
                          No debilitated, combust, or Dusthana chakra blockages
                          detected across your primary planetary rulers.
                        </span>
                      </div>
                    )}

                    {Array.isArray(chart.chakras.strong_chakras) &&
                      chart.chakras.strong_chakras.length > 0 && (
                        <div className="p-3.5 bg-[#F5F6F8] border-[1.5px] border-[#0D1117]">
                          <p className="font-mono text-[11px] font-bold uppercase text-[#0E8A5F] mb-2">
                            NATURALLY EMPOWERED CHAKRAS
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {chart.chakras.strong_chakras.map(
                              (st, idx) => (
                                <span
                                  key={idx}
                                  className="px-3 py-1 bg-[#E7F6F0] border border-[#0E8A5F] font-mono text-xs font-bold text-[#0D1117]"
                                >
                                  {st.strong_chakra} ({st.planet})
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                </OsWindow>
              </section>
            )}

            {/* 5. Sade Sati & Dhaiya Tracker */}
            {sadeSatiTracker && (
              <section id="sade-sati" className="scroll-mt-40">
                <OsWindow
                  title="SATURN_SADE_SATI_MONITOR.SYS"
                  badge={sadeSatiTracker.is_active ? "ACTIVE TRANSIT" : "CLEAR"}
                  variant="white"
                  stacked
                >
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldAlert className="w-5 h-5 text-[#C82333]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Sade Sati &amp; Saturn Dhaiya Tracker
                    </h2>
                  </div>
                  <SadeSatiTrackerPanel tracker={sadeSatiTracker} />
                </OsWindow>
              </section>
            )}

            {/* 6. Lal Kitab Remedies */}
            <section id="lalkitab" className="scroll-mt-40">
              <OsWindow
                title="LAL_KITAB_PRACTICAL_REMEDIES.SYS"
                badge={`${chart.lal_kitab_remedies?.length || 0} REMEDIES`}
                variant="white"
                stacked
              >
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-[#C82333]" />
                  <h2 className="text-xl font-extrabold text-[#0D1117]">
                    Lal Kitab House Remedies
                  </h2>
                </div>

                {Array.isArray(chart.lal_kitab_remedies) &&
                chart.lal_kitab_remedies.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {chart.lal_kitab_remedies.map((rem, idx) => (
                      <div
                        key={idx}
                        className="border-[1.5px] border-[#0D1117] bg-[#FDECEC] p-4 shadow-[3px_3px_0px_#0D1117] flex items-start gap-3"
                      >
                        <div className="px-2.5 py-1.5 bg-[#C82333] text-white border border-[#0D1117] font-mono text-xs font-extrabold uppercase shrink-0 text-center">
                          <div>{rem.planet}</div>
                          {rem.house && (
                            <div className="text-[10px] opacity-90">
                              H{rem.house}
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-[#0D1117] leading-relaxed">
                          {rem.lal_kitab_remedy}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568]">
                    No specific Lal Kitab Karmic House triggers flagged for your
                    current house placements.
                  </div>
                )}
              </OsWindow>
            </section>

            {/* 7. Past Life, Karmic Debts & Retrogrades */}
            {chart.karmic_debts && (
              <section id="karma" className="scroll-mt-40">
                <OsWindow
                  title="KARMIC_NODES_AND_RETROGRADES.SYS"
                  badge="RAHU / KETU AXIS"
                  variant="white"
                  stacked
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Eye className="w-5 h-5 text-[#003F91]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Past Life, Karmic Debts &amp; Retrogrades
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 shadow-[3px_3px_0px_#0D1117]">
                      <span className="px-2 py-0.5 bg-[#0D1117] text-white font-mono text-[10px] font-bold uppercase inline-block mb-2">
                        PAST LIFE MASTERY (KETU)
                      </span>
                      <p className="text-sm text-[#0D1117] leading-relaxed">
                        {chart.karmic_debts.past_life_mastery}
                      </p>
                    </div>

                    <div className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] p-4 shadow-[3px_3px_0px_#0D1117]">
                      <span className="px-2 py-0.5 bg-[#003F91] text-white font-mono text-[10px] font-bold uppercase inline-block mb-2">
                        CURRENT LIFE OBSESSION (RAHU)
                      </span>
                      <p className="text-sm text-[#0D1117] leading-relaxed">
                        {chart.karmic_debts.current_life_obsession}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(chart.karmic_debts.unfinished_business) &&
                    chart.karmic_debts.unfinished_business.length > 0 && (
                      <div className="border-[1.5px] border-[#0D1117] bg-white p-4">
                        <h3 className="font-mono text-xs font-bold uppercase text-[#0D1117] mb-3">
                          RETROGRADE KARMIC DEBTS (UNFINISHED BUSINESS)
                        </h3>
                        <div className="space-y-2">
                          {chart.karmic_debts.unfinished_business.map(
                            (item, idx) => (
                              <div
                                key={idx}
                                className="p-3 bg-[#FEF4E4] border border-[#0D1117] flex items-start gap-3 text-sm text-[#0D1117]"
                              >
                                {item.planet && (
                                  <span className="px-2 py-0.5 bg-[#C97A00] text-white font-mono text-[11px] font-bold uppercase border border-[#0D1117] shrink-0">
                                    {item.planet} (R)
                                  </span>
                                )}
                                <span>{item.insight}</span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                </OsWindow>
              </section>
            )}

            {/* 8. Interactive AstroCartographyMap */}
            {chart.astro_cartography && (
              <section id="cartography" className="scroll-mt-40">
                <OsWindow
                  title="ASTRO_CARTOGRAPHY_WORLD_MAP.SYS"
                  badge="LOCATIONAL ASTROLOGY"
                  variant="white"
                  stacked
                  showScrollbar
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Globe className="w-5 h-5 text-[#003F91]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Interactive Astro-Cartography Map
                    </h2>
                  </div>
                  <AstroCartographyMap cartography={chart.astro_cartography} />
                </OsWindow>
              </section>
            )}

            {/* 9. Varshphal Solar Return & Progressed Chart */}
            {(chart.varshphal || chart.progressed_chart) && (
              <section
                id="varshphal"
                className="scroll-mt-40 grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                {chart.varshphal && (
                  <OsWindow
                    title="VARSHPHAL_SOLAR_RETURN.SYS"
                    badge={`YEAR ${chart.varshphal.target_year || "ACTIVE"}`}
                    variant="white"
                    stacked
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sun className="w-5 h-5 text-[#C97A00]" />
                          <h2 className="text-xl font-extrabold text-[#0D1117]">
                            Varshphal Annual Theme
                          </h2>
                        </div>
                        <span className="px-3 py-1 bg-[#C97A00] text-white border border-[#0D1117] font-mono text-sm font-extrabold">
                          AGE {chart.varshphal.age_in_target_year}
                        </span>
                      </div>

                      <div className="p-4 bg-[#FEF4E4] border-[1.5px] border-[#0D1117] text-sm text-[#0D1117] leading-relaxed">
                        {chart.varshphal.yearly_theme}
                      </div>

                      <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                        <div className="p-3 bg-[#F5F6F8] border border-[#0D1117]">
                          <span className="text-[10px] text-[#4A5568] uppercase block">
                            MUNTHA SIGN
                          </span>
                          <strong className="text-base text-[#003F91]">
                            {chart.varshphal.muntha_sign}
                          </strong>
                        </div>
                        <div className="p-3 bg-[#F5F6F8] border border-[#0D1117]">
                          <span className="text-[10px] text-[#4A5568] uppercase block">
                            ACTIVE HOUSE
                          </span>
                          <strong className="text-base text-[#0D1117]">
                            House {chart.varshphal.muntha_house}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </OsWindow>
                )}

                {chart.progressed_chart && (
                  <OsWindow
                    title="SECONDARY_PROGRESSIONS.SYS"
                    badge="1 DAY = 1 YEAR"
                    variant="white"
                    stacked
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Activity className="w-5 h-5 text-[#0E8A5F]" />
                          <h2 className="text-xl font-extrabold text-[#0D1117]">
                            Progressed Chart State
                          </h2>
                        </div>
                        <span className="px-3 py-1 bg-[#0E8A5F] text-white border border-[#0D1117] font-mono text-sm font-extrabold">
                          {chart.progressed_chart.current_age} YRS
                        </span>
                      </div>

                      <div className="p-4 bg-[#E7F6F0] border-[1.5px] border-[#0D1117] text-sm text-[#0D1117] leading-relaxed">
                        {chart.progressed_chart.insight}
                      </div>

                      <div className="p-3 bg-[#F5F6F8] border border-[#0D1117] font-mono text-xs flex items-center justify-between gap-2">
                        <span className="text-[#4A5568] uppercase">
                          PROGRESSED EPOCH (UTC)
                        </span>
                        <strong className="text-[#003F91]">
                          {chart.progressed_chart.progressed_date_utc}
                        </strong>
                      </div>
                    </div>
                  </OsWindow>
                )}
              </section>
            )}

            {/* 10. Financial Astrology */}
            {chart.financial && (
              <section id="financial" className="scroll-mt-40">
                <OsWindow
                  title="FINANCIAL_ASTROLOGY_WEALTH.SYS"
                  badge="2ND & 11TH HOUSES"
                  variant="white"
                  stacked
                >
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-[#0E8A5F]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Financial Astrology &amp; Wealth Profile
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border-[1.5px] border-[#0D1117] bg-[#E7F6F0] p-4 shadow-[3px_3px_0px_#0D1117] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold uppercase text-[#0E8A5F]">
                          ACCUMULATED WEALTH (2ND HOUSE)
                        </span>
                        <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold">
                          {chart.financial.wealth_house_sign} ·{" "}
                          {chart.financial.wealth_lord}
                        </span>
                      </div>
                      <p className="text-sm text-[#0D1117] leading-relaxed">
                        {chart.financial.accumulation_style}
                      </p>
                      {Array.isArray(chart.financial.wealth_house_occupants) &&
                        chart.financial.wealth_house_occupants.length > 0 && (
                          <div className="font-mono text-[11px] text-[#0D1117] pt-2 border-t border-[#0E8A5F]/30">
                            <strong>2H Occupants:</strong>{" "}
                            {chart.financial.wealth_house_occupants.join(", ")}
                          </div>
                        )}
                    </div>

                    <div className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] p-4 shadow-[3px_3px_0px_#0D1117] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold uppercase text-[#003F91]">
                          LIQUID GAINS &amp; NETWORK (11TH HOUSE)
                        </span>
                        <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold">
                          {chart.financial.gains_house_sign} ·{" "}
                          {chart.financial.gains_lord}
                        </span>
                      </div>
                      <p className="text-sm text-[#0D1117] leading-relaxed">
                        {chart.financial.income_style}
                      </p>
                      {Array.isArray(chart.financial.gains_house_occupants) &&
                        chart.financial.gains_house_occupants.length > 0 && (
                          <div className="font-mono text-[11px] text-[#0D1117] pt-2 border-t border-[#003F91]/30">
                            <strong>11H Occupants:</strong>{" "}
                            {chart.financial.gains_house_occupants.join(", ")}
                          </div>
                        )}
                    </div>
                  </div>

                  {chart.financial.strategy_note && (
                    <div className="mt-4 p-3.5 bg-[#F5F6F8] border-[1.5px] border-[#0D1117] text-xs sm:text-sm text-[#0D1117] leading-relaxed">
                      <span className="font-mono font-bold uppercase text-[#003F91] mr-1.5">
                        CAPITAL STRATEGY:
                      </span>
                      {chart.financial.strategy_note}
                    </div>
                  )}
                </OsWindow>
              </section>
            )}

            {/* 11. Numerology & Namakaran */}
            {(chart.numerology || chart.namakaran) && (
              <section id="numerology" className="scroll-mt-40">
                <OsWindow
                  title="NUMEROLOGY_AND_NAMAKARAN.SYS"
                  badge="CHALDEAN + VEDIC"
                  variant="white"
                  stacked
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Hash className="w-5 h-5 text-[#003F91]" />
                    <h2 className="text-xl font-extrabold text-[#0D1117]">
                      Numerology &amp; Namakaran Syllables
                    </h2>
                  </div>

                  <div className="space-y-5">
                    {chart.numerology && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="border-[1.5px] border-[#0D1117] bg-[#003F91] text-white p-4 shadow-[3px_3px_0px_#0D1117]">
                          <span className="font-mono text-[10px] font-bold uppercase opacity-80 block">
                            MOOLANK (RADICAL NUMBER)
                          </span>
                          <p className="font-mono text-3xl font-extrabold my-1">
                            {chart.numerology.radical_number}
                          </p>
                          <p className="text-xs text-white/90 leading-relaxed">
                            {chart.numerology.radical_interpretation}
                          </p>
                        </div>

                        <div className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] text-[#0D1117] p-4 shadow-[3px_3px_0px_#0D1117]">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] block">
                            BHAGYANK (DESTINY NUMBER)
                          </span>
                          <p className="font-mono text-3xl font-extrabold text-[#003F91] my-1">
                            {chart.numerology.destiny_number}
                          </p>
                          <p className="text-xs text-[#334155] leading-relaxed">
                            {chart.numerology.destiny_interpretation}
                          </p>
                        </div>

                        <div className="border-[1.5px] border-[#0D1117] bg-white text-[#0D1117] p-4 shadow-[3px_3px_0px_#0D1117]">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] block">
                            CHALDEAN NAME NUMBER
                          </span>
                          <p className="font-mono text-3xl font-extrabold text-[#0E8A5F] my-1">
                            {chart.numerology.name_number}
                          </p>
                          <p className="text-xs text-[#334155] leading-relaxed">
                            {chart.numerology.name_interpretation}
                          </p>
                        </div>
                      </div>
                    )}

                    {chart.namakaran && (
                      <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 bg-[#003F91] text-white font-mono text-[10px] font-bold uppercase">
                              NAMAKARAN (BABY NAMING)
                            </span>
                            <span className="font-mono text-xs font-bold text-[#0D1117]">
                              {chart.namakaran.nakshatra} · Pada{" "}
                              {chart.namakaran.pada}
                            </span>
                          </div>
                          <p className="text-sm text-[#0D1117]">
                            {chart.namakaran.recommendation}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {Array.isArray(
                            chart.namakaran.all_nakshatra_syllables
                          ) &&
                            chart.namakaran.all_nakshatra_syllables.map(
                              (syl: string, idx: number) => {
                                const isExact =
                                  syl === chart.namakaran?.exact_syllable;
                                return (
                                  <span
                                    key={idx}
                                    className={cn(
                                      "w-11 h-11 border-[1.5px] border-[#0D1117] font-mono text-sm font-extrabold flex items-center justify-center",
                                      isExact
                                        ? "bg-[#0E8A5F] text-white shadow-[2px_2px_0px_#0D1117]"
                                        : "bg-white text-[#0D1117]"
                                    )}
                                    title={
                                      isExact
                                        ? "Exact Pada Syllable"
                                        : `Pada ${idx + 1}`
                                    }
                                  >
                                    {syl}
                                  </span>
                                );
                              }
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                </OsWindow>
              </section>
            )}

            {/* 12. Jaimini Soul Planets (Chara Karakas) & Fixed Stars / Shadow Self */}
            {(chart.jaimini_karakas || chart.asteroids) && (
              <section id="jaimini" className="scroll-mt-40 space-y-6">
                {chart.jaimini_karakas && (
                  <OsWindow
                    title="JAIMINI_CHARA_KARAKAS.SYS"
                    badge="7 SOUL SIGNIFIERS"
                    variant="white"
                    stacked
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <Flame className="w-5 h-5 text-[#C97A00]" />
                      <h2 className="text-xl font-extrabold text-[#0D1117]">
                        Jaimini Soul Planets (Chara Karakas)
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(chart.jaimini_karakas).map(
                        ([title, data], idx) => {
                          const [karakaCode, meaning] = title.split(" - ");
                          const isAtmakaraka = idx === 0;
                          return (
                            <div
                              key={title}
                              className={cn(
                                "border-[1.5px] border-[#0D1117] p-4 shadow-[3px_3px_0px_#0D1117]",
                                isAtmakaraka
                                  ? "bg-[#003F91] text-white"
                                  : "bg-white text-[#0D1117]"
                              )}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span
                                  className={cn(
                                    "font-mono text-[10px] font-bold uppercase",
                                    isAtmakaraka
                                      ? "text-white/90"
                                      : "text-[#003F91]"
                                  )}
                                >
                                  {karakaCode}
                                </span>
                                {data?.degree !== undefined && (
                                  <span
                                    className={cn(
                                      "px-1.5 py-0.5 font-mono text-[10px] font-bold border",
                                      isAtmakaraka
                                        ? "bg-[#002B6B] border-white/50 text-white"
                                        : "bg-[#F5F6F8] border-[#0D1117] text-[#0D1117]"
                                    )}
                                  >
                                    {Number(data.degree).toFixed(2)}°
                                  </span>
                                )}
                              </div>
                              <h3 className="font-mono text-lg font-extrabold">
                                {data?.planet || "—"}
                              </h3>
                              {meaning && (
                                <p
                                  className={cn(
                                    "text-xs mt-1",
                                    isAtmakaraka
                                      ? "text-white/85"
                                      : "text-[#4A5568]"
                                  )}
                                >
                                  {meaning}
                                </p>
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>
                  </OsWindow>
                )}

                {chart.asteroids && (
                  <OsWindow
                    title="FIXED_STARS_AND_SHADOW_SELF.SYS"
                    badge="CHIRON / LILITH + ROYAL STARS"
                    variant="white"
                    stacked
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <Star className="w-5 h-5 text-[#C82333]" />
                      <h2 className="text-xl font-extrabold text-[#0D1117]">
                        Fixed Stars &amp; The Shadow Self
                      </h2>
                    </div>

                    <div className="space-y-5">
                      {chart.asteroids.shadow_reading && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 border-[1.5px] border-[#C82333] bg-[#FDECEC]">
                            <span className="font-mono text-[10px] font-bold uppercase text-[#C82333] block mb-1">
                              THE CORE WOUND (SHADOW ARCHETYPE)
                            </span>
                            <p className="text-sm font-medium text-[#0D1117]">
                              {chart.asteroids.shadow_reading.wound}
                            </p>
                          </div>
                          <div className="p-4 border-[1.5px] border-[#0E8A5F] bg-[#E7F6F0]">
                            <span className="font-mono text-[10px] font-bold uppercase text-[#0E8A5F] block mb-1">
                              THE HEALING PATH
                            </span>
                            <p className="text-sm font-medium text-[#0D1117]">
                              {chart.asteroids.shadow_reading.healing}
                            </p>
                          </div>
                        </div>
                      )}

                      {Array.isArray(chart.asteroids.fixed_star_conjunctions) &&
                      chart.asteroids.fixed_star_conjunctions.length > 0 ? (
                        <div className="space-y-2.5">
                          <h3 className="font-mono text-xs font-bold uppercase text-[#0D1117]">
                            MAJOR FIXED STAR CONJUNCTIONS (≤ 2.5° ORB)
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {chart.asteroids.fixed_star_conjunctions.map(
                              (conj, idx) => (
                                <div
                                  key={idx}
                                  className="border-[1.5px] border-[#0D1117] bg-white p-4 shadow-[2px_2px_0px_#0D1117] space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-sm font-extrabold text-[#0D1117]">
                                      {conj.star} ☌ {conj.planet}
                                    </span>
                                    <span className="px-2 py-0.5 bg-[#E8EFFA] border border-[#0D1117] font-mono text-[10px] font-bold text-[#003F91]">
                                      {conj.orb}° ORB
                                    </span>
                                  </div>
                                  <p className="font-mono text-[11px] font-bold uppercase text-[#C97A00]">
                                    {conj.myth}
                                  </p>
                                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                                    {conj.significance}
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 border border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568]">
                          No tight Fixed Star conjunctions (within 2.5° orb)
                          detected against Algol, Aldebaran, Sirius, Regulus,
                          Spica, or Antares.
                        </div>
                      )}
                    </div>
                  </OsWindow>
                )}
              </section>
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
