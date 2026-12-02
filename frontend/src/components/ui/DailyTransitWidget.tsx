"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Sparkles,
  Moon,
  Sun,
  Star,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Compass,
  Orbit,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { apiPost, toBirthDataPayload } from "@/lib/api";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import { cn } from "@/lib/utils";

export interface SadeSatiTrackerData {
  is_active: boolean;
  is_sade_sati?: boolean;
  is_dhaiya?: boolean;
  phase?: string | null;
  phase_number?: number | null;
  status_label?: string;
  natal_moon_sign?: number | null;
  natal_moon_sign_name?: string;
  transit_saturn_sign?: number;
  transit_saturn_sign_name?: string;
  saturn_degree_in_sign?: number;
  relative_house_from_moon?: number | null;
  phase_progress_percent?: number;
  overall_progress_percent?: number;
  estimated_days_remaining_in_phase?: number;
  estimated_days_remaining_total?: number;
  transit_date?: string;
  daily_survival_actions?: string[];
  warnings?: string[];
  remedies?: string[];
  summary?: string;
}

interface TransitInsightItem {
  planet: string;
  type: string;
  insight: string;
  sade_sati?: SadeSatiTrackerData;
}

interface TransitAspectObject {
  aspect?: string;
  type?: string;
  natal_planet?: string;
  target_planet?: string;
  planet?: string;
  orb?: number;
}

interface RawTransitEntry {
  planet?: string;
  name?: string;
  sign?: string;
  transit_sign?: string;
  degree_in_sign?: number | string;
  degree?: number | string;
  absolute_degree?: number | string;
  natal_house?: number | string;
  house?: number | string;
  house_vedic?: number | string;
  house_kp?: number | string;
  is_retrograde?: boolean;
  retrograde?: boolean;
  natal_aspects?: Array<string | TransitAspectObject> | string;
  aspects?: Array<string | TransitAspectObject> | string;
}

interface TransitResponseData {
  date?: string;
  insights?: TransitInsightItem[];
  all_transits?: RawTransitEntry[] | Record<string, RawTransitEntry>;
  sade_sati_tracker?: SadeSatiTrackerData;
  dreams?: {
    current_moon_transit?: string;
    subconscious_lord?: string;
    dream_interpretation?: string;
  };
}

interface SadeSatiBadge {
  label: string;
  classes: string;
}

function resolveSadeSatiBadge(tracker: SadeSatiTrackerData | null | undefined): SadeSatiBadge {
  if (!tracker?.is_active) {
    return {
      label: "Clear",
      classes: "bg-[#E7F6F0] text-[#0E8A5F] border-[#0E8A5F]",
    };
  }
  if (tracker?.is_dhaiya) {
    return {
      label: "Dhaiya",
      classes: "bg-[#FEF4E4] text-[#C97A00] border-[#C97A00]",
    };
  }
  const phaseNum = tracker?.phase_number;
  const phaseStr = String(
    tracker?.phase || tracker?.status_label || ""
  ).toLowerCase();
  if (phaseNum === 1 || phaseStr.includes("rising")) {
    return {
      label: "Rising",
      classes: "bg-[#FEF4E4] text-[#C97A00] border-[#C97A00]",
    };
  }
  if (phaseNum === 2 || phaseStr.includes("peak")) {
    return {
      label: "Peak",
      classes: "bg-[#FDECEC] text-[#C82333] border-[#C82333]",
    };
  }
  if (phaseNum === 3 || phaseStr.includes("setting")) {
    return {
      label: "Setting",
      classes: "bg-[#E8EFFA] text-[#003F91] border-[#003F91]",
    };
  }
  return {
    label: "Active",
    classes: "bg-[#FEF4E4] text-[#C97A00] border-[#C97A00]",
  };
}

export function SadeSatiTrackerPanel({
  tracker,
  className,
}: {
  tracker: SadeSatiTrackerData | null | undefined;
  className?: string;
}) {
  if (!tracker) return null;

  const badge = resolveSadeSatiBadge(tracker);
  const phasePct = Math.max(
    0,
    Math.min(100, Number(tracker.phase_progress_percent ?? 0))
  );
  const overallPct = Math.max(
    0,
    Math.min(100, Number(tracker.overall_progress_percent ?? 0))
  );
  const daysInPhase = Number(tracker.estimated_days_remaining_in_phase ?? 0);
  const daysTotal = Number(tracker.estimated_days_remaining_total ?? 0);

  return (
    <div
      className={cn(
        "border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117]",
        className
      )}
    >
      {/* Sub-window Titlebar */}
      <div className="px-4 py-2.5 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert
            className={cn(
              "w-4 h-4",
              tracker.is_active ? "text-[#C82333]" : "text-[#0E8A5F]"
            )}
          />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
            Sade Sati &amp; Saturn Dhaiya Tracker
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase border-[1.5px]",
              badge.classes
            )}
          >
            {badge.label}
          </span>
          {tracker.transit_date && (
            <span className="font-mono text-[10px] text-[#4A5568] border border-[#0D1117] bg-white px-2 py-0.5">
              {tracker.transit_date}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Status Banner + Telemetry Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs sm:text-sm font-bold text-[#0D1117]">
                {tracker.status_label || badge.label}
              </span>
            </div>
            {tracker.summary && (
              <p className="text-sm text-[#334155] leading-relaxed">
                {tracker.summary}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-2">
            <div className="p-2.5 border border-[#0D1117] bg-[#F5F6F8]">
              <p className="font-mono text-[10px] text-[#4A5568] uppercase">
                NATAL MOON
              </p>
              <p className="font-mono text-xs font-bold text-[#0D1117] mt-0.5">
                {tracker.natal_moon_sign_name || "Unknown"}
              </p>
            </div>
            <div className="p-2.5 border border-[#0D1117] bg-[#F5F6F8]">
              <p className="font-mono text-[10px] text-[#4A5568] uppercase">
                TRANSIT SATURN
              </p>
              <p className="font-mono text-xs font-bold text-[#003F91] mt-0.5">
                {tracker.transit_saturn_sign_name || "Unknown"}{" "}
                {tracker.saturn_degree_in_sign !== undefined
                  ? `(${Number(tracker.saturn_degree_in_sign).toFixed(1)}°)`
                  : ""}
              </p>
            </div>
            <div className="p-2.5 border border-[#0D1117] bg-[#F5F6F8]">
              <p className="font-mono text-[10px] text-[#4A5568] uppercase">
                HOUSE FROM MOON
              </p>
              <p className="font-mono text-xs font-bold text-[#0D1117] mt-0.5">
                {tracker.relative_house_from_moon
                  ? `${tracker.relative_house_from_moon}th`
                  : "—"}
              </p>
            </div>
            <div className="p-2.5 border border-[#0D1117] bg-[#F5F6F8]">
              <p className="font-mono text-[10px] text-[#4A5568] uppercase">
                EST. DAYS LEFT
              </p>
              <p className="font-mono text-xs font-bold text-[#C82333] mt-0.5">
                {tracker.is_active
                  ? `${daysInPhase}d phase${
                      daysTotal > daysInPhase ? ` / ${daysTotal}d total` : ""
                    }`
                  : "0 days"}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-[#F5F6F8] border border-[#0D1117]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] font-bold">
              <span className="text-[#0D1117] uppercase">
                PHASE TRANSIT PROGRESS
              </span>
              <span className="text-[#003F91]">{phasePct.toFixed(1)}%</span>
            </div>
            <div className="h-3 w-full bg-white border-[1.5px] border-[#0D1117] overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  tracker.is_active ? "bg-[#003F91]" : "bg-[#0E8A5F]"
                )}
                style={{ width: `${phasePct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] font-bold">
              <span className="text-[#0D1117] uppercase">
                OVERALL SADE SATI ARC (90°)
              </span>
              <span
                className={
                  tracker.is_sade_sati ? "text-[#C82333]" : "text-[#4A5568]"
                }
              >
                {overallPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-3 w-full bg-white border-[1.5px] border-[#0D1117] overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  tracker.is_sade_sati
                    ? "bg-[#C82333]"
                    : tracker.is_dhaiya
                    ? "bg-[#C97A00]"
                    : "bg-[#CBD5E1]"
                )}
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Warnings & Daily Survival Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.isArray(tracker.daily_survival_actions) &&
            tracker.daily_survival_actions.length > 0 && (
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-[#E8EFFA]">
                <p className="font-mono text-[11px] font-bold uppercase text-[#003F91] flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> DAILY SURVIVAL ACTIONS
                </p>
                <ul className="space-y-1.5">
                  {tracker.daily_survival_actions.map(
                    (action: string, idx: number) => (
                      <li
                        key={idx}
                        className="text-xs text-[#0D1117] flex items-start gap-2 leading-relaxed"
                      >
                        <span className="font-mono font-bold text-[#003F91] shrink-0">
                          [{idx + 1}]
                        </span>
                        <span>{action}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

          <div className="space-y-3">
            {Array.isArray(tracker.warnings) && tracker.warnings.length > 0 && (
              <div className="p-3.5 border-[1.5px] border-[#C82333] bg-[#FDECEC]">
                <p className="font-mono text-[11px] font-bold uppercase text-[#C82333] flex items-center gap-1.5 mb-2">
                  <AlertTriangle className="w-3.5 h-3.5" /> ACTIVE WARNINGS
                </p>
                <ul className="space-y-1.5">
                  {tracker.warnings.map((warn: string, idx: number) => (
                    <li
                      key={idx}
                      className="text-xs text-[#0D1117] flex items-start gap-2 leading-relaxed"
                    >
                      <span className="font-mono font-bold text-[#C82333] shrink-0">
                        !
                      </span>
                      <span>{warn}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(tracker.remedies) && tracker.remedies.length > 0 && (
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-[#F5F6F8]">
                <p className="font-mono text-[11px] font-bold uppercase text-[#0D1117] mb-2">
                  SHANI MITIGATION REMEDIES
                </p>
                <ul className="space-y-1.5">
                  {tracker.remedies.map((rem: string, idx: number) => (
                    <li
                      key={idx}
                      className="text-xs text-[#334155] flex items-start gap-2 leading-relaxed"
                    >
                      <span className="font-mono font-bold text-[#0E8A5F] shrink-0">
                        •
                      </span>
                      <span>{rem}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface NormalizedTransitRow {
  planet: string;
  sign: string;
  degree: string;
  natalHouse: string;
  isRetrograde: boolean;
  aspects: string[];
}

function normalizeAllTransits(
  raw: RawTransitEntry[] | Record<string, RawTransitEntry> | undefined | null
): NormalizedTransitRow[] {
  if (!raw) return [];

  const entries: Array<[string, RawTransitEntry]> = Array.isArray(raw)
    ? raw.map((item, i) => [
        String(item?.planet || item?.name || `Planet ${i + 1}`),
        item || {},
      ])
    : typeof raw === "object"
    ? Object.entries(raw)
    : [];

  return entries.map(([planetKey, data]) => {
    const planet = String(data?.planet || planetKey);
    const sign = String(data?.sign || data?.transit_sign || "—");
    const rawDeg =
      data?.degree_in_sign ?? data?.degree ?? data?.absolute_degree;
    const degree =
      rawDeg !== undefined && rawDeg !== null && !Number.isNaN(Number(rawDeg))
        ? `${Number(rawDeg).toFixed(2)}°`
        : typeof rawDeg === "string"
        ? rawDeg
        : "—";

    const rawHouse =
      data?.natal_house ?? data?.house ?? data?.house_vedic ?? data?.house_kp;
    const natalHouse =
      rawHouse !== undefined && rawHouse !== null ? `H${rawHouse}` : "—";

    const isRetrograde = Boolean(
      data?.is_retrograde ?? data?.retrograde ?? false
    );

    const rawAspects = data?.natal_aspects ?? data?.aspects ?? [];
    const aspects: string[] = Array.isArray(rawAspects)
      ? rawAspects
          .map((asp) => {
            if (typeof asp === "string") return asp;
            if (asp && typeof asp === "object") {
              const type = asp.aspect || asp.type || "Aspect";
              const target =
                asp.natal_planet || asp.target_planet || asp.planet || "";
              const orb =
                asp.orb !== undefined ? ` (${Number(asp.orb).toFixed(1)}°)` : "";
              return `${type}${target ? ` ${target}` : ""}${orb}`.trim();
            }
            return "";
          })
          .filter(Boolean)
      : typeof rawAspects === "string" && rawAspects.trim()
      ? [rawAspects.trim()]
      : [];

    return {
      planet,
      sign,
      degree,
      natalHouse,
      isRetrograde,
      aspects,
    };
  });
}

function getInsightAccent(planet: string) {
  switch (planet) {
    case "Moon":
      return {
        icon: Moon,
        headerBg: "bg-[#003F91] text-white",
        badgeBg: "bg-[#E8EFFA] text-[#003F91]",
      };
    case "Sun":
      return {
        icon: Sun,
        headerBg: "bg-[#C97A00] text-white",
        badgeBg: "bg-[#FEF4E4] text-[#C97A00]",
      };
    case "Jupiter":
      return {
        icon: Sparkles,
        headerBg: "bg-[#0E8A5F] text-white",
        badgeBg: "bg-[#E7F6F0] text-[#0E8A5F]",
      };
    case "Saturn":
      return {
        icon: Orbit,
        headerBg: "bg-[#0D1117] text-white",
        badgeBg: "bg-[#F5F6F8] text-[#0D1117]",
      };
    default:
      return {
        icon: Star,
        headerBg: "bg-[#00429D] text-white",
        badgeBg: "bg-[#E8EFFA] text-[#003F91]",
      };
  }
}

export default function DailyTransitWidget() {
  const { primaryProfile } = useUser();
  const [transits, setTransits] = useState<TransitResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTransits = useCallback(async () => {
    if (!primaryProfile) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiPost<TransitResponseData>("/api/v1/transits", {
        person: toBirthDataPayload(primaryProfile),
      });
      setTransits(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch live planetary transits."
      );
    } finally {
      setIsLoading(false);
    }
  }, [primaryProfile]);

  useEffect(() => {
    fetchTransits();
  }, [fetchTransits]);

  if (!primaryProfile) return null;

  const sadeSatiTracker =
    transits?.sade_sati_tracker ||
    transits?.insights?.find((i) => i.planet === "Saturn")?.sade_sati ||
    null;

  const allTransitRows = normalizeAllTransits(transits?.all_transits);

  return (
    <OsWindow
      title="DAILY_CELESTIAL_TRANSITS.SYS"
      badge={transits?.date || "LIVE ORBIT"}
      variant="white"
      stacked
      showScrollbar
      headerRight={
        <button
          type="button"
          onClick={fetchTransits}
          disabled={isLoading}
          className="px-2 py-0.5 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] font-mono text-[10px] font-bold uppercase text-[#0D1117] flex items-center gap-1 cursor-pointer disabled:opacity-50"
          title="Refresh Transits"
        >
          <RefreshCw
            className={cn("w-3 h-3", isLoading && "animate-spin")}
          />
          <span className="hidden sm:inline">SYNC</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-28 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] animate-pulse"
              />
            ))}
          </div>
          <div className="h-32 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] animate-pulse" />
        </div>
      ) : error ? (
        <div className="p-5 border-[1.5px] border-[#C82333] bg-[#FDECEC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase text-[#C82333]">
              TRANSIT_SYNC_ERROR
            </p>
            <p className="text-sm text-[#0D1117] mt-1">{error}</p>
          </div>
          <OsButton variant="danger" size="sm" onClick={fetchTransits}>
            Retry Sync
          </OsButton>
        </div>
      ) : transits ? (
        <div className="space-y-6">
          {/* 4 Main Transit Insight Cards (Moon, Sun, Jupiter, Saturn) */}
          {Array.isArray(transits.insights) && transits.insights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {transits.insights.map((insight, idx) => {
                const accent = getInsightAccent(insight.planet);
                const Icon = accent.icon;
                return (
                  <div
                    key={`${insight.planet}-${idx}`}
                    className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] flex flex-col"
                  >
                    <div
                      className={cn(
                        "px-3.5 py-2 border-b-[1.5px] border-[#0D1117] flex items-center justify-between gap-2",
                        accent.headerBg
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="font-mono text-xs font-extrabold uppercase tracking-wider">
                          {insight.planet}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-[#0D1117]",
                          accent.badgeBg
                        )}
                      >
                        {insight.type}
                      </span>
                    </div>
                    <div className="p-4 text-sm text-[#0D1117] leading-relaxed flex-1">
                      {insight.insight}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sade Sati & Dhaiya Tracker */}
          {sadeSatiTracker && (
            <SadeSatiTrackerPanel tracker={sadeSatiTracker} />
          )}

          {/* All 9 Planets Live Transit Matrix */}
          {allTransitRows.length > 0 && (
            <div className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117]">
              <div className="px-4 py-2.5 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#003F91]" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
                    All 9 Planets Live Transit Matrix
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#003F91] text-white border border-[#0D1117]">
                  {allTransitRows.length} BODIES
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="bg-[#003F91] text-white font-mono text-[11px] uppercase tracking-wider border-b-[1.5px] border-[#0D1117]">
                      <th className="py-2.5 px-3 border-r border-[#002B6B]">
                        Planet
                      </th>
                      <th className="py-2.5 px-3 border-r border-[#002B6B]">
                        Transit Sign
                      </th>
                      <th className="py-2.5 px-3 border-r border-[#002B6B]">
                        Degree
                      </th>
                      <th className="py-2.5 px-3 border-r border-[#002B6B]">
                        Natal House
                      </th>
                      <th className="py-2.5 px-3 border-r border-[#002B6B]">
                        Motion
                      </th>
                      <th className="py-2.5 px-3">Natal Aspects</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allTransitRows.map((row, rIdx) => (
                      <tr
                        key={row.planet + rIdx}
                        className={cn(
                          "border-b border-[#CBD5E1] last:border-b-0 text-xs",
                          rIdx % 2 === 0 ? "bg-white" : "bg-[#F5F6F8]"
                        )}
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-[#0D1117] border-r border-[#E2E6EE]">
                          {row.planet}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#003F91] border-r border-[#E2E6EE]">
                          {row.sign}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#0D1117] border-r border-[#E2E6EE]">
                          {row.degree}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold border-r border-[#E2E6EE]">
                          <span className="px-2 py-0.5 bg-[#E8EFFA] text-[#003F91] border border-[#0D1117]">
                            {row.natalHouse}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono border-r border-[#E2E6EE]">
                          {row.isRetrograde ? (
                            <span
                              className="inline-flex items-center justify-center px-2 py-0.5 bg-[#FDECEC] text-[#C82333] border border-[#C82333] font-bold text-[10px]"
                              title="Retrograde"
                            >
                              R
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center px-2 py-0.5 bg-[#E7F6F0] text-[#0E8A5F] border border-[#0E8A5F] font-bold text-[10px]">
                              D
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {row.aspects.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {row.aspects.map((asp, aIdx) => (
                                <span
                                  key={aIdx}
                                  className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold text-[#0D1117]"
                                >
                                  {asp}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="font-mono text-[11px] text-[#64748B]">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Dream Interpretation Tonight */}
          {transits.dreams && (
            <div className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] shadow-[3px_3px_0px_#0D1117]">
              <div className="px-4 py-2.5 border-b-[1.5px] border-[#0D1117] bg-[#003F91] text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4" />
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                    Tonight&apos;s Dream Interpretation
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                  <span className="px-2 py-0.5 bg-white text-[#003F91] font-bold border border-[#0D1117]">
                    TRANSIT MOON: {transits.dreams.current_moon_transit}
                  </span>
                  <span className="px-2 py-0.5 bg-[#002B6B] text-white font-bold border border-white/40">
                    12H LORD: {transits.dreams.subconscious_lord}
                  </span>
                </div>
              </div>
              <div className="p-4 text-sm text-[#0D1117] leading-relaxed">
                {transits.dreams.dream_interpretation}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="font-mono text-xs text-[#4A5568]">
          Unable to load celestial transits today.
        </p>
      )}
    </OsWindow>
  );
}
