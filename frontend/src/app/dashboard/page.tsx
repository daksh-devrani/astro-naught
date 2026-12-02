"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Plus,
  Trash2,
  Sparkles,
  Bot,
  Clock,
  Users,
  MapPin,
  Calendar,
  Compass,
  ArrowRight,
  Heart,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { apiPost, SavedProfile, toBirthDataPayload } from "@/lib/api";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import DailyTransitWidget from "@/components/ui/DailyTransitWidget";
import DailyAlmanacWidget from "@/components/ui/DailyAlmanacWidget";
import { cn } from "@/lib/utils";

interface DashboardChartSummary {
  ascendant?: {
    sign?: string;
    degree_in_sign?: number;
    kp_sub_lord?: string;
  };
  planets?: {
    Moon?: {
      sign?: string;
      degree_in_sign?: number;
      house_vedic?: number;
      house?: number;
    };
  };
  moon_attributes?: {
    nakshatra?: string;
    pada?: number;
    gana?: string;
  };
}

function formatProfileDateTime(profile: SavedProfile | null | undefined): string {
  if (profile?.local_date && profile?.local_time) {
    const tz =
      profile.timezone_offset !== undefined
        ? ` (UTC${Number(profile.timezone_offset) >= 0 ? "+" : ""}${profile.timezone_offset})`
        : "";
    return `${profile.local_date} · ${profile.local_time}${tz}`;
  }
  const y = profile?.year;
  const m = String(profile?.month ?? "").padStart(2, "0");
  const d = String(profile?.day ?? "").padStart(2, "0");
  const hh = String(Math.floor(Number(profile?.utc_hour ?? 0))).padStart(2, "0");
  const mm = String(Math.floor(Number(profile?.utc_minute ?? 0))).padStart(2, "0");
  return `${y}-${m}-${d} · ${hh}:${mm} UTC`;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 75) return "bg-[#002B6B] text-white";
  if (score >= 55) return "bg-[#00429D] text-white";
  if (score >= 40) return "bg-[#DCE7F9] text-[#0D1117]";
  return "bg-[#FDECEC] text-[#C82333]";
}

export default function DashboardPage() {
  const { primaryProfile, savedMatches, removeMatch, isHydrated } = useUser();
  const router = useRouter();
  const [chartSummary, setChartSummary] = useState<DashboardChartSummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  useEffect(() => {
    if (!isHydrated || !primaryProfile) return;

    let cancelled = false;
    const loadSummary = async () => {
      setIsLoadingSummary(true);
      try {
        const data = await apiPost<DashboardChartSummary>(
          "/api/v1/chart",
          toBirthDataPayload(primaryProfile)
        );
        if (!cancelled) {
          setChartSummary(data);
        }
      } catch (err) {
        console.error("Failed to load chart summary for dashboard", err);
      } finally {
        if (!cancelled) {
          setIsLoadingSummary(false);
        }
      }
    };

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, primaryProfile]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]">
        <OsNavbar
          currentPath="/dashboard"
          pageLabel="astro-naught.os/dashboard"
        />
        <div className="max-w-3xl mx-auto px-4 py-20">
          <OsWindow title="SYSTEM_BOOT.EXE" badge="LOADING" variant="white">
            <div className="py-10 text-center font-mono text-xs font-bold uppercase tracking-wider text-[#003F91] animate-pulse">
              INITIALIZING PERSONAL COSMIC OS WORKSPACE...
            </div>
          </OsWindow>
        </div>
      </div>
    );
  }

  if (!primaryProfile) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]">
        <OsNavbar
          currentPath="/dashboard"
          pageLabel="astro-naught.os/dashboard"
        />
        <div className="max-w-2xl mx-auto px-4 py-16">
          <OsWindow
            title="PROFILE_REQUIRED.SYS"
            badge="NO ACTIVE CHART"
            variant="white"
            stacked
          >
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 mx-auto border-[1.5px] border-[#0D1117] bg-[#E8EFFA] flex items-center justify-center shadow-[3px_3px_0px_#0D1117]">
                <User className="w-8 h-8 text-[#003F91]" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0D1117]">
                  No Primary Birth Profile Loaded
                </h1>
                <p className="text-sm text-[#4A5568] max-w-md mx-auto leading-relaxed">
                  Compute your natal chart on the Launchpad and save it as your
                  primary profile to unlock Daily Transits, Panchang Muhurat,
                  Deep Insights, and your Synastry Leaderboard.
                </p>
              </div>
              <Link href="/">
                <OsButton variant="primary" size="lg">
                  <Compass className="w-4 h-4" />
                  Launch Chart Engine
                  <ArrowRight className="w-4 h-4" />
                </OsButton>
              </Link>
            </div>
          </OsWindow>
        </div>
      </div>
    );
  }

  const ascendant = chartSummary?.ascendant;
  const moonPlanet = chartSummary?.planets?.Moon;
  const moonAttrs = chartSummary?.moon_attributes;

  return (
    <main className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] pb-20">
      <OsNavbar
        currentPath="/dashboard"
        pageLabel="astro-naught.os/dashboard"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* 1. Profile Summary OS Window */}
        <OsWindow
          title={`ACTIVE_PROFILE // ${String(primaryProfile.name || "SEEKER").toUpperCase()}`}
          badge={`${String(primaryProfile.ayanamsa_type || "KP").toUpperCase()} SYSTEM`}
          variant="white"
          stacked
          headerRight={
            <Link
              href="/"
              className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] text-[#0D1117]"
            >
              EDIT PROFILE
            </Link>
          }
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Ascendant */}
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-[#E8EFFA] shadow-[2px_2px_0px_#0D1117]">
                <span className="font-mono text-[10px] font-bold uppercase text-[#003F91] block">
                  ASCENDANT (LAGNA)
                </span>
                <p className="font-mono text-lg font-extrabold text-[#0D1117] mt-1">
                  {isLoadingSummary && !ascendant
                    ? "SYNCING..."
                    : ascendant?.sign || "—"}
                </p>
                {ascendant?.degree_in_sign !== undefined && (
                  <p className="font-mono text-[11px] text-[#4A5568] mt-0.5">
                    {Number(ascendant.degree_in_sign).toFixed(2)}° · Sub{" "}
                    {ascendant.kp_sub_lord || "—"}
                  </p>
                )}
              </div>

              {/* Moon Sign */}
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-white shadow-[2px_2px_0px_#0D1117]">
                <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] block">
                  MOON SIGN (RASHI)
                </span>
                <p className="font-mono text-lg font-extrabold text-[#003F91] mt-1">
                  {isLoadingSummary && !moonPlanet
                    ? "SYNCING..."
                    : moonPlanet?.sign || "—"}
                </p>
                {moonPlanet?.degree_in_sign !== undefined && (
                  <p className="font-mono text-[11px] text-[#4A5568] mt-0.5">
                    {Number(moonPlanet.degree_in_sign).toFixed(2)}° · House{" "}
                    {moonPlanet.house_vedic || moonPlanet.house || "—"}
                  </p>
                )}
              </div>

              {/* Nakshatra */}
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-white shadow-[2px_2px_0px_#0D1117]">
                <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] block">
                  JANMA NAKSHATRA
                </span>
                <p className="font-mono text-lg font-extrabold text-[#0D1117] mt-1">
                  {isLoadingSummary && !moonAttrs
                    ? "SYNCING..."
                    : moonAttrs?.nakshatra || "—"}
                </p>
                {moonAttrs?.pada && (
                  <p className="font-mono text-[11px] text-[#4A5568] mt-0.5">
                    Pada {moonAttrs.pada}
                    {moonAttrs.gana ? ` · ${moonAttrs.gana} Gana` : ""}
                  </p>
                )}
              </div>

              {/* Active Location / Time */}
              <div className="p-3.5 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] shadow-[2px_2px_0px_#0D1117]">
                <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#003F91]" /> ACTIVE TELEMETRY
                </span>
                <p className="font-mono text-xs font-bold text-[#0D1117] mt-1.5 truncate">
                  {primaryProfile.location_name ||
                    `${Number(primaryProfile.latitude).toFixed(2)}°, ${Number(
                      primaryProfile.longitude
                    ).toFixed(2)}°`}
                </p>
                <p className="font-mono text-[11px] text-[#4A5568] mt-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {formatProfileDateTime(primaryProfile)}
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Navigation Modules */}
            <div className="pt-3 border-t-[1.5px] border-[#E2E6EE] flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                QUICK_LAUNCH_MODULES:
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link href="/oracle">
                  <OsButton variant="primary" size="sm">
                    <Bot className="w-3.5 h-3.5" /> Oracle
                  </OsButton>
                </Link>
                <Link href="/insights">
                  <OsButton variant="secondary" size="sm">
                    <Sparkles className="w-3.5 h-3.5 text-[#003F91]" /> Deep
                    Insights
                  </OsButton>
                </Link>
                <Link href="/prashna">
                  <OsButton variant="secondary" size="sm">
                    <Clock className="w-3.5 h-3.5 text-[#0E8A5F]" /> Prashna
                  </OsButton>
                </Link>
                <Link href="/match">
                  <OsButton variant="secondary" size="sm">
                    <Users className="w-3.5 h-3.5 text-[#C82333]" /> Synastry
                    Match
                  </OsButton>
                </Link>
              </div>
            </div>
          </div>
        </OsWindow>

        {/* 2. Multi-Agent Council Oracle Banner (Cobalt Variant) */}
        <section>
          <OsWindow
            title="MULTI_AGENT_COUNCIL_ORACLE.EXE"
            badge="KP + VEDIC COUNCIL"
            variant="cobalt"
            stacked
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 border-[1.5px] border-white bg-[#002B6B] flex items-center justify-center shrink-0 shadow-[3px_3px_0px_#001B44]">
                  <Bot className="w-7 h-7 text-white" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                      Multi-Agent Council Oracle
                    </h2>
                    <span className="px-2 py-0.5 bg-white text-[#003F91] font-mono text-[10px] font-bold uppercase border border-[#0D1117]">
                      REAL-TIME SYNTHESIS
                    </span>
                  </div>
                  <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
                    Query career timing, relationships, or life pivots. Our
                    Multi-Agent Council combines your deterministic KP cusps,
                    active Dasha, and live planetary transits to deliver
                    grounded guidance.
                  </p>
                </div>
              </div>

              <Link href="/oracle" className="shrink-0">
                <OsButton variant="secondary" size="lg">
                  Consult Council →
                </OsButton>
              </Link>
            </div>
          </OsWindow>
        </section>

        {/* 3. Daily Orbit Section */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-[#0D1117] pb-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#003F91]">
                LOOP_03 // LIVE TELEMETRY
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0D1117]">
                Your Daily Orbit
              </h2>
            </div>

            <Link href="/insights">
              <OsButton variant="cobalt" size="sm">
                <Sparkles className="w-3.5 h-3.5" />
                View Deep Insights →
              </OsButton>
            </Link>
          </div>

          <DailyTransitWidget />
          <DailyAlmanacWidget />
        </section>

        {/* 4. Saved Matches Leaderboard OS Windows */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-[1.5px] border-[#0D1117] pb-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#003F91]">
                LOOP_02 // SYNASTRY LEADERBOARD
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0D1117]">
                Saved Matches ({savedMatches.length})
              </h2>
            </div>

            <Link href="/match">
              <OsButton variant="primary" size="sm">
                <Plus className="w-4 h-4" /> Add Match
              </OsButton>
            </Link>
          </div>

          {savedMatches.length === 0 ? (
            <OsWindow
              title="MATCH_LEADERBOARD.EMPTY"
              badge="0 SAVED"
              variant="grid"
            >
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto border-[1.5px] border-[#0D1117] bg-white flex items-center justify-center shadow-[3px_3px_0px_#0D1117]">
                  <Heart className="w-6 h-6 text-[#C82333]" />
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-sm font-bold text-[#0D1117]">
                    No Saved Compatibility Matches Yet
                  </p>
                  <p className="text-xs text-[#4A5568]">
                    Run an Ashtakoot &amp; KP Synastry analysis to pin partner
                    or friend scores here.
                  </p>
                </div>
                <Link href="/match">
                  <OsButton variant="secondary" size="sm">
                    <Plus className="w-3.5 h-3.5" /> Compute First Match
                  </OsButton>
                </Link>
              </div>
            </OsWindow>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {savedMatches.map((match, idx) => {
                const score = Math.round(Number(match.overall_score ?? 0));
                const categories = match.report?.categories || {};
                const emotional = categories.emotional ?? 0;
                const longTerm = categories.long_term ?? 0;

                return (
                  <OsWindow
                    key={match.id}
                    title={match.name}
                    badge={`#${idx + 1} · ${score}%`}
                    variant="white"
                    stacked
                  >
                    <div className="space-y-4">
                      {/* Score Matrix Bar */}
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-[10px] uppercase text-[#4A5568]">
                            SAVED: {match.date_saved}
                          </p>
                          <p className="font-mono text-xs font-bold text-[#0D1117] mt-0.5">
                            SYNASTRY SCORE
                          </p>
                        </div>
                        <span
                          className={cn(
                            "px-3 py-1.5 font-mono text-lg font-extrabold border-[1.5px] border-[#0D1117]",
                            getScoreBadgeClasses(score)
                          )}
                        >
                          {score}%
                        </span>
                      </div>

                      {/* Score Progress Meter */}
                      <div className="h-2.5 w-full bg-[#F5F6F8] border border-[#0D1117] overflow-hidden">
                        <div
                          className="h-full bg-[#00429D]"
                          style={{
                            width: `${Math.max(0, Math.min(100, score))}%`,
                          }}
                        />
                      </div>

                      {/* Category Matrix Cells */}
                      <div className="grid grid-cols-2 border-t-[1.5px] border-l-[1.5px] border-[#0D1117]">
                        <div className="p-2.5 border-r-[1.5px] border-b-[1.5px] border-[#0D1117] bg-[#E8EFFA]">
                          <span className="font-mono text-[10px] uppercase text-[#4A5568] block">
                            EMOTIONAL
                          </span>
                          <span className="font-mono text-sm font-extrabold text-[#003F91]">
                            {emotional}%
                          </span>
                        </div>
                        <div className="p-2.5 border-r-[1.5px] border-b-[1.5px] border-[#0D1117] bg-[#E7F6F0]">
                          <span className="font-mono text-[10px] uppercase text-[#4A5568] block">
                            LONG-TERM
                          </span>
                          <span className="font-mono text-sm font-extrabold text-[#0E8A5F]">
                            {longTerm}%
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-1">
                        <OsButton
                          variant="danger"
                          size="sm"
                          onClick={() => removeMatch(match.id)}
                          title="Remove Match"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </OsButton>
                        <OsButton
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => router.push(`/match?id=${match.id}`)}
                        >
                          View Details →
                        </OsButton>
                      </div>
                    </div>
                  </OsWindow>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
