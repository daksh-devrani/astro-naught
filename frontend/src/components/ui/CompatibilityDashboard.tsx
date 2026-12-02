"use client";

import { useState } from "react";
import {
  Heart,
  Activity,
  MessageCircle,
  Link2,
  Shield,
  Users,
  Save,
  Share2,
  Check,
  Sparkles,
  Compass,
  AlertTriangle,
  CheckCircle2,
  Copy,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import NorthIndianChart, {
  type HouseData,
  type PlanetInfo,
} from "@/components/charts/NorthIndianChart";
import { useUser } from "@/context/UserContext";
import {
  apiPost,
  getSignName,
  mapChartToNorthIndianHouses,
} from "@/lib/api";

interface CompatibilityDashboardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  report: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  personAInfo?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  personBInfo?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData?: any;
  isSharedView?: boolean;
}

interface KootaDefinition {
  title: string;
  domain: string;
  key: string;
  max: number;
  traitKey: string;
}

const KOOTA_MATRIX_DEFS: KootaDefinition[] = [
  { title: "Varna", domain: "Ego & Purpose", key: "varna", max: 1, traitKey: "varna" },
  { title: "Vashya", domain: "Magnetism", key: "vashya", max: 2, traitKey: "vashya" },
  { title: "Tara", domain: "Destiny & Health", key: "tara", max: 3, traitKey: "nakshatra" },
  { title: "Yoni", domain: "Physical Instinct", key: "yoni", max: 4, traitKey: "yoni" },
  {
    title: "Graha Maitri",
    domain: "Mental Rapport",
    key: "graha_maitri",
    max: 5,
    traitKey: "maitri_lord",
  },
  { title: "Gana", domain: "Temperament", key: "gana", max: 6, traitKey: "gana" },
  { title: "Bhakoot", domain: "Emotional Flow", key: "bhakoot", max: 7, traitKey: "sign" },
  { title: "Nadi", domain: "Vitality & Genes", key: "nadi", max: 8, traitKey: "nadi" },
];

function normalizeCompositePlanets(rawPlanets: unknown): PlanetInfo[] {
  if (!Array.isArray(rawPlanets)) return [];
  return rawPlanets
    .map((p): PlanetInfo | null => {
      if (typeof p === "string") {
        return { name: p };
      }
      if (p && typeof p === "object") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const obj = p as Record<string, any>;
        const name = String(obj.name || obj.planet || "").trim();
        if (!name) return null;
        const degVal = obj.degree ?? obj.degree_in_sign;
        return {
          name,
          degree:
            degVal !== undefined && Number.isFinite(Number(degVal))
              ? Number(degVal)
              : undefined,
          isExalted: Boolean(obj.isExalted ?? obj.is_exalted),
          isDebilitated: Boolean(obj.isDebilitated ?? obj.is_debilitated),
          isVargottama: Boolean(obj.isVargottama ?? obj.is_vargottama),
          isPushkara: Boolean(obj.isPushkara ?? obj.is_pushkara),
        };
      }
      return null;
    })
    .filter((p): p is PlanetInfo => p !== null);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeCompositeHouses(compositeChart: any): HouseData[] {
  if (!compositeChart) return [];

  const housesRaw = compositeChart.houses;
  const fallbackAscSign = Number(
    compositeChart.ascendant?.sign_number ||
      compositeChart.ascendant_sign_number ||
      1
  );

  if (Array.isArray(housesRaw) && housesRaw.length > 0) {
    return housesRaw
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((h: any, idx: number): HouseData => {
        const houseNumber = Number(h.houseNumber ?? h.house_number ?? idx + 1);
        const rashiNumber = Number(
          h.rashiNumber ??
            h.rashi_number ??
            ((fallbackAscSign + houseNumber - 2) % 12) + 1
        );
        return {
          houseNumber,
          rashiNumber,
          planets: normalizeCompositePlanets(h.planets),
        };
      })
      .sort((a, b) => a.houseNumber - b.houseNumber);
  }

  if (housesRaw && typeof housesRaw === "object" && !Array.isArray(housesRaw)) {
    const result: HouseData[] = [];
    for (let h = 1; h <= 12; h++) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const entry: any = housesRaw[h] ?? housesRaw[String(h)];
      if (Array.isArray(entry)) {
        result.push({
          houseNumber: h,
          rashiNumber: ((fallbackAscSign + h - 2) % 12) + 1,
          planets: normalizeCompositePlanets(entry),
        });
      } else if (entry && typeof entry === "object") {
        result.push({
          houseNumber: Number(entry.houseNumber ?? entry.house_number ?? h),
          rashiNumber: Number(
            entry.rashiNumber ??
              entry.rashi_number ??
              ((fallbackAscSign + h - 2) % 12) + 1
          ),
          planets: normalizeCompositePlanets(entry.planets),
        });
      } else {
        result.push({
          houseNumber: h,
          rashiNumber: ((fallbackAscSign + h - 2) % 12) + 1,
          planets: [],
        });
      }
    }
    return result;
  }

  if (compositeChart.ascendant && compositeChart.planets) {
    return mapChartToNorthIndianHouses(compositeChart, "D1", "vedic");
  }

  return [];
}

function getScoreTier(score: number): {
  label: string;
  badgeColor: string;
} {
  if (score >= 80) {
    return { label: "HIGH RESONANCE", badgeColor: "bg-[#0E8A5F] text-white" };
  }
  if (score >= 65) {
    return { label: "STRONG ALIGNMENT", badgeColor: "bg-[#00429D] text-white" };
  }
  if (score >= 50) {
    return { label: "BALANCED SYNERGY", badgeColor: "bg-[#C97A00] text-white" };
  }
  return { label: "GROWTH EDGE", badgeColor: "bg-[#C82333] text-white" };
}

export default function CompatibilityDashboard({
  report,
  personAInfo,
  personBInfo,
  formData,
  isSharedView = false,
}: CompatibilityDashboardProps) {
  const { saveMatch } = useUser();
  const router = useRouter();
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [shareUrlPreview, setShareUrlPreview] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  if (!report) return null;

  const overallScore = Number(report.overall_score ?? 0);
  const scoreTier = getScoreTier(overallScore);

  const p1Name = personAInfo?.name || formData?.person_a?.name || "Partner 1";
  const p2Name = personBInfo?.name || formData?.person_b?.name || "Partner 2";
  const p1Asc = personAInfo?.ascendant || "Natal";
  const p2Asc = personBInfo?.ascendant || "Partner";

  const strengths: string[] = Array.isArray(report.top_strengths)
    ? report.top_strengths
    : [];
  const challenges: string[] = Array.isArray(report.potential_challenges)
    ? report.potential_challenges
    : [];
  const categoriesData = report.categories || {};

  const compositeChart = report.composite_chart;
  const compositeHouses = compositeChart
    ? normalizeCompositeHouses(compositeChart)
    : [];
  const compositeAscSign =
    compositeChart?.ascendant?.sign ||
    compositeChart?.ascendant_sign ||
    (compositeHouses[0]?.rashiNumber
      ? getSignName(compositeHouses[0].rashiNumber)
      : "Unknown");

  const handleShare = async () => {
    setIsSharing(true);
    setShareError(null);
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const sourceCode = urlParams.get("ref");

      const data = await apiPost<{ short_code: string }>("/api/v1/share", {
        type: "match",
        input_payload: formData || {},
        result_payload: {
          match_report: report,
          person_a_info: { name: p1Name, ascendant: p1Asc },
          person_b_info: { name: p2Name, ascendant: p2Asc },
        },
        source_report_code: sourceCode,
      });

      const shareUrl = `${window.location.origin}/r/${data.short_code}`;
      setShareUrlPreview(shareUrl);

      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        // Fallback: URL is still shown in the inline share banner below.
      }
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 4000);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate share link.";
      setShareError(msg);
    } finally {
      setIsSharing(false);
    }
  };

  const handleSaveToDashboard = () => {
    saveMatch({
      id: Date.now().toString(),
      name: p2Name,
      overall_score: overallScore,
      report: {
        ...report,
        person_a_ascendant: p1Asc,
        person_b_ascendant: p2Asc,
      },
      personInfo: formData?.person_b || { name: p2Name },
      date_saved: new Date().toLocaleDateString(),
    });
    router.push("/dashboard");
  };

  const categories = [
    {
      key: "emotional",
      title: "Emotional Connection",
      icon: Heart,
      barColor: "bg-[#00429D]",
    },
    {
      key: "communication",
      title: "Communication",
      icon: MessageCircle,
      barColor: "bg-[#003F91]",
    },
    {
      key: "physical",
      title: "Physical Attraction",
      icon: Activity,
      barColor: "bg-[#C97A00]",
    },
    {
      key: "long_term",
      title: "Long-Term Stability",
      icon: Shield,
      barColor: "bg-[#0E8A5F]",
    },
    {
      key: "family",
      title: "Values & Family",
      icon: Users,
      barColor: "bg-[#4A7AC7]",
    },
  ];

  const circumference = 2 * Math.PI * 56;
  const clampedScore = Math.max(0, Math.min(100, overallScore));
  const strokeDashoffset =
    circumference - (circumference * clampedScore) / 100;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 pb-16">
      {/* 1. Retro-OS Cobalt Hero Score & Partner Pairing Window */}
      <OsWindow
        title="SYNASTRY-MATRIX.REPORT"
        badge={scoreTier.label}
        variant="cobalt"
        stacked
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Partner Headers */}
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
              <div className="bg-white text-[#0D1117] border-[1.5px] border-[#0D1117] p-4 shadow-[3px_3px_0px_#001B44]">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#003F91]">
                  Partner 01 // Querent
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5 truncate">
                  {p1Name}
                </h2>
                <p className="font-mono text-xs text-[#0D1117]/75 uppercase mt-1">
                  {p1Asc} Ascendant
                </p>
              </div>

              <div className="flex justify-center">
                <div className="w-11 h-11 bg-[#002B6B] border-[1.5px] border-white flex items-center justify-center shadow-[2px_2px_0px_#001B44]">
                  <Link2 className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="bg-white text-[#0D1117] border-[1.5px] border-[#0D1117] p-4 shadow-[3px_3px_0px_#001B44]">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#003F91]">
                  Partner 02 // Match
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5 truncate">
                  {p2Name}
                </h2>
                <p className="font-mono text-xs text-[#0D1117]/75 uppercase mt-1">
                  {p2Asc} Ascendant
                </p>
              </div>
            </div>

            {/* Quick Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-[#002B6B] border border-white/30 px-3.5 py-2.5">
                <span className="block font-mono text-[10px] uppercase text-white/70">
                  Ashtakoot Score
                </span>
                <span className="font-mono text-lg font-extrabold text-white">
                  {report.ashtakoot ? `${report.ashtakoot.total_score} / 36` : "—"}
                </span>
              </div>
              <div className="bg-[#002B6B] border border-white/30 px-3.5 py-2.5">
                <span className="block font-mono text-[10px] uppercase text-white/70">
                  Social Friendship
                </span>
                <span className="font-mono text-lg font-extrabold text-white">
                  {report.social_synastry
                    ? `${report.social_synastry.overall_friendship_score}%`
                    : "—"}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-[#002B6B] border border-white/30 px-3.5 py-2.5">
                <span className="block font-mono text-[10px] uppercase text-white/70">
                  Composite Ascendant
                </span>
                <span className="font-mono text-lg font-extrabold text-white truncate block">
                  {compositeChart ? compositeAscSign : "Standard"}
                </span>
              </div>
            </div>
          </div>

          {/* Crisp Overall Score Ring Box */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center bg-white text-[#0D1117] border-[1.5px] border-[#0D1117] p-5 shadow-[4px_4px_0px_#001B44]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#003F91] mb-2">
              Overall Compatibility Index
            </span>
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg
                viewBox="0 0 132 132"
                className="w-full h-full -rotate-90"
                aria-label={`Overall compatibility ${overallScore} percent`}
              >
                <circle
                  cx="66"
                  cy="66"
                  r="56"
                  fill="none"
                  stroke="#E2E6EE"
                  strokeWidth="10"
                />
                <circle
                  cx="66"
                  cy="66"
                  r="56"
                  fill="none"
                  stroke="#00429D"
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="square"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-black text-[#0D1117] leading-none">
                  {overallScore}
                  <span className="text-lg text-[#00429D]">%</span>
                </span>
                <span
                  className={`mt-1.5 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider border border-[#0D1117] ${scoreTier.badgeColor}`}
                >
                  {scoreTier.label}
                </span>
              </div>
            </div>
          </div>
        </div>
      </OsWindow>

      {/* 2. Ashtakoot 36-Guna Cobalt Matrix (Slide 8 Heatmap Style) */}
      {report.ashtakoot && (
        <OsWindow
          title="ASHTAKOOT-36-GUNA.HEATMAP"
          badge={`${report.ashtakoot.total_score} / ${report.ashtakoot.max_score || 36} GUNAS`}
          variant="white"
          stacked
        >
          <div className="space-y-5">
            {/* Matrix Summary & Cobalt Legend */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b-[1.5px] border-[#0D1117]">
              <div className="flex flex-wrap items-center gap-4">
                <div className="px-4 py-2 bg-[#003F91] text-white border-[1.5px] border-[#0D1117] shadow-[3px_3px_0px_#0D1117]">
                  <span className="block font-mono text-[10px] uppercase text-white/80">
                    Total Score
                  </span>
                  <span className="font-mono text-2xl font-black">
                    {report.ashtakoot.total_score}{" "}
                    <span className="text-sm font-bold text-white/75">/ 36</span>
                  </span>
                </div>

                {(report.ashtakoot.boy_nakshatra ||
                  report.ashtakoot.girl_nakshatra) && (
                  <div className="font-mono text-xs space-y-1">
                    <div>
                      <span className="text-[#0D1117]/60 uppercase">P1 Moon Star: </span>
                      <span className="font-bold text-[#003F91]">
                        {report.ashtakoot.boy_nakshatra || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#0D1117]/60 uppercase">P2 Moon Star: </span>
                      <span className="font-bold text-[#003F91]">
                        {report.ashtakoot.girl_nakshatra || "—"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Heatmap Color Legend */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase font-bold">
                <span className="px-2 py-1 bg-[#00429D] text-white border border-[#0D1117]">
                  High (≥75%)
                </span>
                <span className="px-2 py-1 bg-[#4A7AC7] text-white border border-[#0D1117]">
                  Mid (40–74%)
                </span>
                <span className="px-2 py-1 bg-white text-[#C82333] border-[1.5px] border-[#C82333]">
                  Low / 0 (&lt;40%)
                </span>
              </div>
            </div>

            {/* 8-Koota Cobalt-to-White Confusion Matrix Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t-[1.5px] border-l-[1.5px] border-[#0D1117]">
              {KOOTA_MATRIX_DEFS.map((koota) => {
                const rawScore = Number(
                  report.ashtakoot?.breakdown?.[koota.key] ?? 0
                );
                const ratio = koota.max > 0 ? rawScore / koota.max : 0;

                const isHigh = ratio >= 0.75;
                const isMid = ratio >= 0.4 && ratio < 0.75;

                const cellSurface = isHigh
                  ? "bg-[#00429D] text-white border-[#0D1117]"
                  : isMid
                  ? "bg-[#4A7AC7] text-white border-[#0D1117]"
                  : "bg-white text-[#0D1117] border-[#C82333] ring-2 ring-inset ring-[#C82333]/50";

                const badgeSurface = isHigh || isMid
                  ? "bg-white text-[#003F91] border-[#0D1117]"
                  : "bg-[#C82333] text-white border-[#0D1117]";

                const traitBoxSurface = isHigh || isMid
                  ? "bg-black/15 border-white/30 text-white"
                  : "bg-[#FFF5F5] border-[#C82333]/40 text-[#0D1117]";

                const p1Trait =
                  report.ashtakoot?.boy_traits?.[koota.traitKey] ?? "—";
                const p2Trait =
                  report.ashtakoot?.girl_traits?.[koota.traitKey] ?? "—";

                return (
                  <div
                    key={koota.key}
                    className={`p-4 border-r-[1.5px] border-b-[1.5px] flex flex-col justify-between gap-3 transition-colors ${cellSurface}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider">
                          {koota.title}
                        </h3>
                        <p
                          className={`font-mono text-[10px] uppercase mt-0.5 ${
                            isHigh || isMid ? "text-white/80" : "text-slate-500"
                          }`}
                        >
                          {koota.domain}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 font-mono text-xs font-black border shrink-0 ${badgeSurface}`}
                      >
                        {rawScore}/{koota.max}
                      </span>
                    </div>

                    {report.ashtakoot?.boy_traits &&
                      report.ashtakoot?.girl_traits && (
                        <div
                          className={`border px-2.5 py-1.5 font-mono text-[10px] space-y-1 ${traitBoxSurface}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="opacity-75 uppercase">P1:</span>
                            <span className="font-bold truncate">{p1Trait}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="opacity-75 uppercase">P2:</span>
                            <span className="font-bold truncate">{p2Trait}</span>
                          </div>
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </div>
        </OsWindow>
      )}

      {/* 3. Social Synastry (Communication, Emotional Trust, Core Values) */}
      {report.social_synastry && (
        <OsWindow
          title="SOCIAL-SYNASTRY.INDEX"
          badge="FRIENDSHIP & TRUST"
          variant="grid"
          stacked
        >
          <div className="space-y-5">
            {report.social_synastry.insight && (
              <div className="bg-white border-[1.5px] border-[#0D1117] px-4 py-3 shadow-[3px_3px_0px_#0D1117]">
                <p className="font-sans text-sm sm:text-base font-medium text-[#0D1117]">
                  &ldquo;{report.social_synastry.insight}&rdquo;
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  label: "Communication",
                  sub: "Mercury Element Sync",
                  score: report.social_synastry.communication_score,
                },
                {
                  label: "Emotional Trust",
                  sub: "Moon Element Sync",
                  score: report.social_synastry.emotional_trust_score,
                },
                {
                  label: "Core Values",
                  sub: "Sun Element Sync",
                  score: report.social_synastry.core_values_score,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[3px_3px_0px_#0D1117] flex items-center justify-between"
                >
                  <div>
                    <span className="block font-mono text-xs font-bold uppercase text-[#0D1117]">
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 uppercase">
                      {item.sub}
                    </span>
                  </div>
                  <span className="font-mono text-2xl font-black text-[#00429D]">
                    {item.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </OsWindow>
      )}

      {/* 4. Five Category Progress Bars + Top Strengths & Potential Friction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <OsWindow
          title="ALIGNMENT-DIMENSIONS.BARS"
          badge="5 AXES"
          variant="white"
          stacked
        >
          <div className="space-y-4">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const pct = Math.max(
                0,
                Math.min(100, Number(categoriesData[cat.key] ?? 0))
              );
              return (
                <div key={cat.key} className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-bold uppercase text-[#0D1117] flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#003F91]" />
                      {cat.title}
                    </span>
                    <span className="font-black text-[#003F91]">{pct}%</span>
                  </div>
                  <div className="h-4 w-full bg-[#F5F6F8] border-[1.5px] border-[#0D1117] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full transition-all duration-700 ${cat.barColor}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </OsWindow>

        <div className="space-y-6">
          <OsWindow
            title="TOP-STRENGTHS.LOG"
            badge={`${strengths.length} HARMONICS`}
            variant="white"
            stacked
          >
            <ul className="space-y-2.5">
              {strengths.length > 0 ? (
                strengths.map((str, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-[#0D1117] bg-[#F5F6F8] border border-[#0D1117] px-3 py-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0E8A5F] shrink-0 mt-0.5" />
                    <span className="leading-snug">{str}</span>
                  </li>
                ))
              ) : (
                <li className="font-mono text-xs text-slate-500 italic">
                  No major harmonic peaks logged.
                </li>
              )}
            </ul>
          </OsWindow>

          <OsWindow
            title="POTENTIAL-FRICTION.LOG"
            badge={`${challenges.length} ADVISORIES`}
            variant="white"
            stacked
          >
            <ul className="space-y-2.5">
              {challenges.length > 0 ? (
                challenges.map((chl, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-[#0D1117] bg-[#FFF5F5] border border-[#C82333] px-3 py-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-[#C82333] shrink-0 mt-0.5" />
                    <span className="leading-snug">{chl}</span>
                  </li>
                ))
              ) : (
                <li className="font-mono text-xs text-slate-500 italic">
                  No major planetary friction detected.
                </li>
              )}
            </ul>
          </OsWindow>
        </div>
      </div>

      {/* 5. Composite Relationship Midpoint Chart */}
      {compositeChart && compositeHouses.length > 0 && (
        <OsWindow
          title="COMPOSITE-MIDPOINT-CHART.D1"
          badge="RELATIONSHIP ENTITY"
          variant="white"
          stacked
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 flex justify-center">
              <NorthIndianChart
                houses={compositeHouses}
                title={`Composite Lagna · ${compositeAscSign}`}
                className="w-full"
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-[#003F91] text-white border-[1.5px] border-[#0D1117] p-4 shadow-[3px_3px_0px_#0D1117]">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-white/80 mb-1">
                  <Compass className="w-4 h-4" />
                  Composite Ascendant &amp; Relationship Identity
                </div>
                <p className="font-mono text-lg font-extrabold">
                  {compositeAscSign} Midpoint Lagna
                </p>
                {compositeChart.relationship_theme && (
                  <p className="text-sm text-white/95 mt-2 leading-relaxed">
                    {compositeChart.relationship_theme}
                  </p>
                )}
              </div>

              {/* House & Planet Placement Summary */}
              <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#0D1117] mb-3">
                  <Sparkles className="w-4 h-4 text-[#003F91]" />
                  Midpoint Planetary Distribution
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {compositeHouses
                    .filter((h) => h.planets.length > 0)
                    .map((h) => (
                      <div
                        key={h.houseNumber}
                        className="bg-white border border-[#0D1117] px-2.5 py-2 font-mono text-[11px]"
                      >
                        <span className="block font-bold text-[#003F91]">
                          H{h.houseNumber} · {getSignName(h.rashiNumber)}
                        </span>
                        <span className="text-[#0D1117] font-semibold">
                          {h.planets.map((p) => p.name).join(", ")}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </OsWindow>
      )}

      {/* 6. Save & Share Action Bar */}
      {!isSharedView && (
        <OsWindow
          title="SYNASTRY-ACTIONS.CTL"
          variant="white"
          bodyClassName="p-4 sm:p-5"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="font-mono text-xs text-[#0D1117]/80">
              Archive this match to your Personal OS Dashboard or generate a
              permalink snapshot.
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <OsButton
                type="button"
                variant="primary"
                size="md"
                onClick={handleSaveToDashboard}
              >
                <Save className="w-4 h-4" />
                Save to Dashboard
              </OsButton>

              <OsButton
                type="button"
                variant={shareSuccess ? "emerald" : "cobalt"}
                size="md"
                onClick={handleShare}
                disabled={isSharing}
              >
                {isSharing ? (
                  "Generating Link..."
                ) : shareSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Share Report
                  </>
                )}
              </OsButton>
            </div>
          </div>

          {shareUrlPreview && (
            <div className="mt-3 bg-[#E8EFFA] border-[1.5px] border-[#003F91] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-[#003F91] font-bold truncate">
                Share URL: {shareUrlPreview}
              </span>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(shareUrlPreview)}
                className="font-mono text-[10px] font-bold uppercase px-2 py-1 bg-white border border-[#0D1117] flex items-center gap-1 cursor-pointer hover:bg-[#F5F6F8]"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
          )}

          {shareError && (
            <p className="mt-2 font-mono text-xs font-bold text-[#C82333]">
              ⚠ {shareError}
            </p>
          )}
        </OsWindow>
      )}
    </div>
  );
}
