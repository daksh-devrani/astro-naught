"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Clock,
  Calendar,
  AlertTriangle,
  ShieldCheck,
  Star,
  RefreshCw,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { apiPost } from "@/lib/api";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import { cn } from "@/lib/utils";

interface PanchangLimbEntry {
  name?: string;
  tithi_number?: number;
  paksha?: string;
  percent_complete?: number;
  yoga_number?: number;
  karana_number?: number;
}

interface MuhuratWindow {
  name: string;
  is_auspicious?: boolean;
  start_time: string;
  end_time: string;
  description?: string;
}

interface ChoghadiyaSlot {
  slot?: number;
  name?: string;
  choghadiya?: string;
  quality?: string;
  nature?: string;
  category?: string;
  ruler?: string;
  planet?: string;
  lord?: string;
  start_time?: string;
  start?: string;
  end_time?: string;
  end?: string;
}

interface AlmanacResponseData {
  date?: string;
  panchang?: {
    tithi?: PanchangLimbEntry | string;
    yoga?: PanchangLimbEntry | string;
    karana?: PanchangLimbEntry | string;
  };
  sun_times?: {
    sunrise?: string;
    sunset?: string;
    sunrise_utc?: string;
    sunset_utc?: string;
    daylight_duration?: string;
    day_duration?: string;
  };
  muhurat?: {
    abhijit_muhurat?: MuhuratWindow | null;
    rahu_kaal?: MuhuratWindow | null;
    gulika_kaal?: MuhuratWindow | null;
    yamaganda_kaal?: MuhuratWindow | null;
  };
  choghadiya?: {
    day?: ChoghadiyaSlot[];
    night?: ChoghadiyaSlot[];
  };
  moon_phase?: {
    phase_name?: string;
    degrees_ahead_of_sun?: number;
    ritual_suggestion?: string;
    journaling_prompt?: string;
  };
  festival?: {
    festival: string;
    type?: string;
    significance?: string;
    rules?: string;
  } | null;
}

function resolveChoghadiyaTone(slot: ChoghadiyaSlot): {
  label: string;
  cardClass: string;
  badgeClass: string;
} {
  const rawQuality = String(
    slot?.quality ?? slot?.nature ?? slot?.category ?? ""
  )
    .trim()
    .toLowerCase();
  const slotName = String(slot?.name ?? slot?.choghadiya ?? "")
    .trim()
    .toLowerCase();

  const isGood =
    rawQuality.includes("good") ||
    rawQuality.includes("auspicious") ||
    rawQuality.includes("best") ||
    rawQuality.includes("gain") ||
    (!rawQuality && ["amrit", "shubh", "labh"].some((k) => slotName.includes(k)));

  const isNeutral =
    rawQuality.includes("neutral") ||
    rawQuality.includes("moving") ||
    rawQuality.includes("moderate") ||
    (!rawQuality && slotName.includes("char"));

  if (isGood) {
    return {
      label: slot?.quality || "Good",
      cardClass: "border-[#0E8A5F] bg-[#E7F6F0]",
      badgeClass: "bg-[#0E8A5F] text-white border-[#0D1117]",
    };
  }
  if (isNeutral) {
    return {
      label: slot?.quality || "Neutral",
      cardClass: "border-[#003F91] bg-[#E8EFFA]",
      badgeClass: "bg-[#003F91] text-white border-[#0D1117]",
    };
  }
  return {
    label: slot?.quality || "Avoid",
    cardClass: "border-[#C82333] bg-[#FDECEC]",
    badgeClass: "bg-[#C82333] text-white border-[#0D1117]",
  };
}

function renderPanchangName(entry: PanchangLimbEntry | string | number | null | undefined): string {
  if (entry === null || entry === undefined) return "—";
  if (typeof entry === "string" || typeof entry === "number") {
    return String(entry);
  }
  if (typeof entry === "object") {
    return String(entry.name || "—");
  }
  return "—";
}

export default function DailyAlmanacWidget() {
  const { primaryProfile } = useUser();
  const [almanac, setAlmanac] = useState<AlmanacResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [choghadiyaTab, setChoghadiyaTab] = useState<"day" | "night">("day");

  const fetchAlmanac = useCallback(async () => {
    if (!primaryProfile) return;
    setIsLoading(true);
    setError(null);
    try {
      const now = new Date();
      const data = await apiPost<AlmanacResponseData>("/api/v1/almanac", {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        latitude: Number(primaryProfile.latitude) || 28.6139,
        longitude: Number(primaryProfile.longitude) || 77.209,
      });
      setAlmanac(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load daily Panchang & Muhurat."
      );
    } finally {
      setIsLoading(false);
    }
  }, [primaryProfile]);

  useEffect(() => {
    fetchAlmanac();
  }, [fetchAlmanac]);

  if (!primaryProfile) return null;

  const tithiObj =
    almanac?.panchang?.tithi && typeof almanac.panchang.tithi === "object"
      ? almanac.panchang.tithi
      : null;
  const yogaObj =
    almanac?.panchang?.yoga && typeof almanac.panchang.yoga === "object"
      ? almanac.panchang.yoga
      : null;
  const karanaObj =
    almanac?.panchang?.karana && typeof almanac.panchang.karana === "object"
      ? almanac.panchang.karana
      : null;

  const tithiPercent = Math.max(
    0,
    Math.min(100, Number(tithiObj?.percent_complete ?? 0))
  );

  const muhuratMap = almanac?.muhurat || {};
  const muhuratItems = [
    muhuratMap.abhijit_muhurat,
    muhuratMap.rahu_kaal,
    muhuratMap.gulika_kaal,
    muhuratMap.yamaganda_kaal,
  ].filter(Boolean);

  const sunTimes = almanac?.sun_times || null;
  const sunriseVal = sunTimes?.sunrise || sunTimes?.sunrise_utc || null;
  const sunsetVal = sunTimes?.sunset || sunTimes?.sunset_utc || null;
  const daylightVal =
    sunTimes?.daylight_duration || sunTimes?.day_duration || null;

  const choghadiyaDay = Array.isArray(almanac?.choghadiya?.day)
    ? almanac.choghadiya.day
    : [];
  const choghadiyaNight = Array.isArray(almanac?.choghadiya?.night)
    ? almanac.choghadiya.night
    : [];
  const hasChoghadiya = choghadiyaDay.length > 0 || choghadiyaNight.length > 0;
  const activeChoghadiyaSlots =
    choghadiyaTab === "day" ? choghadiyaDay : choghadiyaNight;

  return (
    <OsWindow
      title="DAILY_ALMANAC_PANCHANG.SYS"
      badge={almanac?.date || "TODAY"}
      variant="white"
      stacked
      showScrollbar
      headerRight={
        <button
          type="button"
          onClick={fetchAlmanac}
          disabled={isLoading}
          className="px-2 py-0.5 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] font-mono text-[10px] font-bold uppercase text-[#0D1117] flex items-center gap-1 cursor-pointer disabled:opacity-50"
          title="Refresh Almanac"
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((k) => (
              <div
                key={k}
                className="h-28 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] animate-pulse"
              />
            ))}
          </div>
          <div className="h-24 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] animate-pulse" />
        </div>
      ) : error ? (
        <div className="p-5 border-[1.5px] border-[#C82333] bg-[#FDECEC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase text-[#C82333]">
              ALMANAC_SYNC_ERROR
            </p>
            <p className="text-sm text-[#0D1117] mt-1">{error}</p>
          </div>
          <OsButton variant="danger" size="sm" onClick={fetchAlmanac}>
            Retry Sync
          </OsButton>
        </div>
      ) : almanac ? (
        <div className="space-y-6">
          {/* Top Row: Vedic Panchang Limbs + Sunrise/Sunset Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Panchang Limbs Card */}
            <div className="lg:col-span-7 border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117]">
              <div className="px-4 py-2 border-b-[1.5px] border-[#0D1117] bg-[#003F91] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider">
                    Vedic Panchang Limbs
                  </span>
                </div>
                {tithiObj?.paksha && (
                  <span className="px-2 py-0.5 bg-white text-[#003F91] border border-[#0D1117] font-mono text-[10px] font-bold uppercase">
                    {tithiObj.paksha}
                  </span>
                )}
              </div>

              <div className="p-4 space-y-4">
                {/* Tithi + Percent Progress Bar */}
                <div className="p-3 bg-[#F5F6F8] border border-[#0D1117] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-[#4A5568] block">
                        TITHI (LUNAR DAY)
                      </span>
                      <span className="font-mono text-base font-extrabold text-[#0D1117]">
                        {renderPanchangName(almanac.panchang?.tithi)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {tithiObj?.tithi_number && (
                        <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold text-[#003F91]">
                          #{tithiObj.tithi_number}/30
                        </span>
                      )}
                      {tithiObj?.percent_complete !== undefined && (
                        <span className="font-mono text-xs font-extrabold text-[#003F91]">
                          {tithiPercent.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  {tithiObj?.percent_complete !== undefined && (
                    <div className="h-2.5 w-full bg-white border border-[#0D1117] overflow-hidden">
                      <div
                        className="h-full bg-[#003F91] transition-all"
                        style={{ width: `${tithiPercent}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Yoga & Karana */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-white border border-[#0D1117] flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-[#4A5568] block">
                        NITYA YOGA
                      </span>
                      <span className="font-mono text-sm font-bold text-[#0D1117]">
                        {renderPanchangName(almanac.panchang?.yoga)}
                      </span>
                    </div>
                    {yogaObj?.yoga_number && (
                      <span className="px-2 py-0.5 bg-[#E8EFFA] border border-[#0D1117] font-mono text-[10px] font-bold text-[#003F91]">
                        #{yogaObj.yoga_number}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white border border-[#0D1117] flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-[#4A5568] block">
                        KARANA (HALF-TITHI)
                      </span>
                      <span className="font-mono text-sm font-bold text-[#0D1117]">
                        {renderPanchangName(almanac.panchang?.karana)}
                      </span>
                    </div>
                    {karanaObj?.karana_number && (
                      <span className="px-2 py-0.5 bg-[#E8EFFA] border border-[#0D1117] font-mono text-[10px] font-bold text-[#003F91]">
                        #{karanaObj.karana_number}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sunrise / Sunset Telemetry */}
            <div className="lg:col-span-5 border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] flex flex-col">
              <div className="px-4 py-2 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-[#C97A00]" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
                    Solar Horizon Telemetry
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#4A5568]">
                  {Number(primaryProfile.latitude).toFixed(2)}°,{" "}
                  {Number(primaryProfile.longitude).toFixed(2)}°
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                {sunriseVal || sunsetVal ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-[#FEF4E4] border border-[#0D1117]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#C97A00]">
                          <Sunrise className="w-3.5 h-3.5" /> SUNRISE
                        </div>
                        <p className="font-mono text-sm sm:text-base font-extrabold text-[#0D1117] mt-1">
                          {sunriseVal || "—"}
                        </p>
                      </div>
                      <div className="p-3 bg-[#E8EFFA] border border-[#0D1117]">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#003F91]">
                          <Sunset className="w-3.5 h-3.5" /> SUNSET
                        </div>
                        <p className="font-mono text-sm sm:text-base font-extrabold text-[#0D1117] mt-1">
                          {sunsetVal || "—"}
                        </p>
                      </div>
                    </div>

                    {daylightVal && (
                      <div className="px-3 py-2 bg-[#F5F6F8] border border-[#0D1117] flex items-center justify-between font-mono text-xs">
                        <span className="text-[#4A5568] uppercase">
                          DAYLIGHT SPAN
                        </span>
                        <span className="font-bold text-[#0D1117]">
                          {daylightVal}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 bg-[#F5F6F8] border border-dashed border-[#0D1117] font-mono text-xs text-[#4A5568] flex-1 flex items-center justify-center text-center">
                    Muhurat windows below are anchored to local solar sunrise &amp;
                    sunset for your active coordinates.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Muhurat Grid (Abhijit, Rahu Kaal, Gulika Kaal, Yamaganda Kaal) */}
          {muhuratItems.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#003F91]" />
                  Auspicious &amp; Inauspicious Muhurat Windows
                </h3>
                <span className="font-mono text-[10px] text-[#4A5568]">
                  {muhuratItems.length} WINDOWS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {muhuratItems.map((m, idx) => {
                  if (!m) return null;
                  const isGood = Boolean(m.is_auspicious);
                  return (
                    <div
                      key={`${m.name}-${idx}`}
                      className={cn(
                        "border-[1.5px] p-4 shadow-[3px_3px_0px_#0D1117] flex flex-col justify-between gap-3",
                        isGood
                          ? "border-[#0E8A5F] bg-[#E7F6F0]"
                          : "border-[#C82333] bg-[#FDECEC]"
                      )}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="font-mono text-xs font-extrabold uppercase text-[#0D1117]">
                            {m.name}
                          </span>
                          <span
                            className={cn(
                              "px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase border border-[#0D1117] shrink-0 flex items-center gap-1",
                              isGood
                                ? "bg-[#0E8A5F] text-white"
                                : "bg-[#C82333] text-white"
                            )}
                          >
                            {isGood ? (
                              <ShieldCheck className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {isGood ? "GOOD" : "AVOID"}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed">
                          {m.description}
                        </p>
                      </div>

                      <div className="px-2.5 py-2 bg-white border border-[#0D1117] font-mono text-xs font-bold text-[#0D1117] flex items-center justify-between gap-2">
                        <Clock
                          className={cn(
                            "w-3.5 h-3.5 shrink-0",
                            isGood ? "text-[#0E8A5F]" : "text-[#C82333]"
                          )}
                        />
                        <span className="truncate">
                          {m.start_time} - {m.end_time}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Day / Night Choghadiya Toggle Grid */}
          {hasChoghadiya && (
            <div className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117]">
              <div className="px-4 py-2.5 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-[#003F91]" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
                    Choghadiya Time Matrix
                  </span>
                </div>

                {/* Day / Night Toggle */}
                <div className="flex items-center border-[1.5px] border-[#0D1117] bg-white">
                  <button
                    type="button"
                    onClick={() => setChoghadiyaTab("day")}
                    className={cn(
                      "px-3 py-1 font-mono text-[11px] font-bold uppercase flex items-center gap-1.5 cursor-pointer transition-colors",
                      choghadiyaTab === "day"
                        ? "bg-[#003F91] text-white"
                        : "bg-white text-[#0D1117] hover:bg-[#E8EFFA]"
                    )}
                  >
                    <Sun className="w-3.5 h-3.5" /> DAY ({choghadiyaDay.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setChoghadiyaTab("night")}
                    className={cn(
                      "px-3 py-1 border-l-[1.5px] border-[#0D1117] font-mono text-[11px] font-bold uppercase flex items-center gap-1.5 cursor-pointer transition-colors",
                      choghadiyaTab === "night"
                        ? "bg-[#003F91] text-white"
                        : "bg-white text-[#0D1117] hover:bg-[#E8EFFA]"
                    )}
                  >
                    <Moon className="w-3.5 h-3.5" /> NIGHT (
                    {choghadiyaNight.length})
                  </button>
                </div>
              </div>

              <div className="p-4">
                {activeChoghadiyaSlots.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {activeChoghadiyaSlots.map((slot, idx) => {
                      const tone = resolveChoghadiyaTone(slot);
                      const slotTitle =
                        slot.name || slot.choghadiya || `Slot ${idx + 1}`;
                      const start = slot.start_time || slot.start || "—";
                      const end = slot.end_time || slot.end || "—";
                      const ruler = slot.planet || slot.lord || slot.ruler;
                      return (
                        <div
                          key={`${choghadiyaTab}-${slotTitle}-${idx}`}
                          className={cn(
                            "border-[1.5px] p-3 flex flex-col justify-between gap-2",
                            tone.cardClass
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-xs font-extrabold uppercase text-[#0D1117]">
                                {slotTitle}
                              </p>
                              {ruler && (
                                <p className="font-mono text-[10px] text-[#4A5568]">
                                  Lord: {ruler}
                                </p>
                              )}
                            </div>
                            <span
                              className={cn(
                                "px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase border",
                                tone.badgeClass
                              )}
                            >
                              {tone.label}
                            </span>
                          </div>

                          <div className="px-2 py-1 bg-white border border-[#0D1117] font-mono text-[11px] font-bold text-[#0D1117] text-center">
                            {start} – {end}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#4A5568]">
                    No {choghadiyaTab} Choghadiya slots returned.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Moon Phase & Journal Prompt */}
          {almanac.moon_phase && (
            <div className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] shadow-[3px_3px_0px_#0D1117] p-4 sm:p-5 flex flex-col md:flex-row gap-4 items-start md:items-center">
              <div className="w-16 h-16 border-[1.5px] border-[#0D1117] bg-[#003F91] text-white flex flex-col items-center justify-center shrink-0">
                <Moon className="w-7 h-7" />
                {almanac.moon_phase.degrees_ahead_of_sun !== undefined && (
                  <span className="font-mono text-[9px] font-bold mt-1">
                    {Math.round(almanac.moon_phase.degrees_ahead_of_sun)}°
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-mono text-sm font-extrabold uppercase text-[#003F91]">
                    {almanac.moon_phase.phase_name}
                  </h3>
                  <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold uppercase text-[#0D1117]">
                    LUNAR PHASE RITUAL
                  </span>
                </div>
                <p className="text-sm text-[#0D1117] leading-relaxed">
                  {almanac.moon_phase.ritual_suggestion}
                </p>
                <div className="p-3 bg-white border-[1.5px] border-[#0D1117] text-xs sm:text-sm text-[#0D1117]">
                  <span className="font-mono font-bold uppercase text-[#003F91] mr-1.5">
                    JOURNAL PROMPT:
                  </span>
                  <span className="italic">
                    &ldquo;{almanac.moon_phase.journaling_prompt}&rdquo;
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Festival & Vrat */}
          {almanac.festival && (
            <div className="border-[1.5px] border-[#0D1117] bg-[#FEF4E4] shadow-[3px_3px_0px_#0D1117] p-4 sm:p-5 flex items-start gap-4">
              <div className="w-12 h-12 border-[1.5px] border-[#0D1117] bg-[#C97A00] text-white flex items-center justify-center shrink-0">
                <Star className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-mono text-base font-extrabold uppercase text-[#0D1117]">
                    {almanac.festival.festival}
                  </h3>
                  <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold uppercase text-[#C97A00]">
                    {almanac.festival.type}
                  </span>
                </div>
                <p className="text-sm text-[#0D1117]">
                  {almanac.festival.significance}
                </p>
                {almanac.festival.rules && (
                  <p className="font-mono text-xs text-[#4A5568] pt-1">
                    OBSERVANCE: {almanac.festival.rules}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="font-mono text-xs text-[#4A5568]">
          Unable to load daily almanac.
        </p>
      )}
    </OsWindow>
  );
}
