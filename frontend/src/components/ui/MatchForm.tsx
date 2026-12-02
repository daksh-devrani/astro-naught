"use client";

import { useState } from "react";
import {
  Users,
  Heart,
  Globe,
  Calendar,
  Clock,
  Sparkles,
  ArrowLeftRight,
  Compass,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import LocationPicker from "@/components/ui/LocationPicker";
import { useUser } from "@/context/UserContext";
import {
  convertLocalToUtcParts,
  estimateTimezoneOffset,
  TIMEZONE_OPTIONS,
  type BirthDataPayload,
} from "@/lib/api";

interface MatchFormProps {
  onSubmit: (formData: {
    person_a: BirthDataPayload;
    person_b: BirthDataPayload;
  }) => void;
  isLoading: boolean;
}

type GenderOption = "Male" | "Female" | "Other";
type AyanamsaOption = "kp" | "lahiri" | "raman";

interface PartnerDraft {
  name: string;
  gender: GenderOption;
  date: string;
  time: string;
  timezoneOffset: number;
  latitude: number;
  longitude: number;
  locationLabel: string;
  ayanamsa_type: AyanamsaOption;
  sourceMode: "local" | "legacy-utc" | "manual";
}

interface ProfileLike {
  name?: string;
  gender?: string;
  local_date?: string;
  local_time?: string;
  timezone_offset?: number | string;
  year?: number;
  month?: number;
  day?: number;
  utc_hour?: number;
  utc_minute?: number;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  locationName?: string;
  ayanamsa_type?: string;
}

function normalizeTimezoneOffsetHours(rawOffset: unknown, fallback = 5.5): number {
  if (rawOffset === undefined || rawOffset === null || rawOffset === "") {
    return fallback;
  }
  const num = Number(rawOffset);
  if (!Number.isFinite(num)) return fallback;
  // Support legacy minute-based offsets (e.g. 330 for IST, -300 for EST) cleanly.
  if (Math.abs(num) > 24) {
    return Number((num / 60).toFixed(2));
  }
  return num;
}

function normalizeGender(raw?: string): GenderOption {
  if (raw === "Female" || raw === "Other" || raw === "Male") return raw;
  return "Male";
}

function normalizeAyanamsa(raw?: string): AyanamsaOption {
  const lower = (raw || "kp").toLowerCase();
  if (lower === "lahiri" || lower === "raman") return lower;
  return "kp";
}

function buildPartnerAFromProfile(profile: ProfileLike | null): PartnerDraft {
  if (!profile) {
    return {
      name: "",
      gender: "Male",
      date: "1995-08-15",
      time: "09:30",
      timezoneOffset: 5.5,
      latitude: 28.6139,
      longitude: 77.209,
      locationLabel: "New Delhi, Delhi, India",
      ayanamsa_type: "kp",
      sourceMode: "manual",
    };
  }

  const hasLocalFields = Boolean(profile.local_date && profile.local_time);

  if (hasLocalFields) {
    // Default 330 minutes (5.5 hours) when timezone_offset is absent on a local-time profile.
    const normalizedTz = normalizeTimezoneOffsetHours(
      profile.timezone_offset ?? 330,
      5.5
    );
    return {
      name: profile.name || "Partner 1",
      gender: normalizeGender(profile.gender),
      date: String(profile.local_date),
      time: String(profile.local_time),
      timezoneOffset: normalizedTz,
      latitude: Number.isFinite(Number(profile.latitude))
        ? Number(profile.latitude)
        : 28.6139,
      longitude: Number.isFinite(Number(profile.longitude))
        ? Number(profile.longitude)
        : 77.209,
      locationLabel: profile.location_name || profile.locationName || "",
      ayanamsa_type: normalizeAyanamsa(profile.ayanamsa_type),
      sourceMode: "local",
    };
  }

  // Legacy UTC-only profile: keep time in UTC and lock offset to 0 so submit never double-subtracts 5h30m.
  const y = Number(profile.year) || 1995;
  const m = String(Number(profile.month) || 1).padStart(2, "0");
  const d = String(Number(profile.day) || 1).padStart(2, "0");
  const hh = String(Math.floor(Number(profile.utc_hour ?? 12))).padStart(2, "0");
  const mm = String(Math.floor(Number(profile.utc_minute ?? 0))).padStart(
    2,
    "0"
  );

  return {
    name: profile.name || "Partner 1",
    gender: normalizeGender(profile.gender),
    date: `${y}-${m}-${d}`,
    time: `${hh}:${mm}`,
    timezoneOffset: 0,
    latitude: Number.isFinite(Number(profile.latitude))
      ? Number(profile.latitude)
      : 28.6139,
    longitude: Number.isFinite(Number(profile.longitude))
      ? Number(profile.longitude)
      : 77.209,
    locationLabel: profile.location_name || profile.locationName || "",
    ayanamsa_type: normalizeAyanamsa(profile.ayanamsa_type),
    sourceMode: "legacy-utc",
  };
}

const DEFAULT_PARTNER_B: PartnerDraft = {
  name: "",
  gender: "Female",
  date: "1996-11-03",
  time: "18:45",
  timezoneOffset: 5.5,
  latitude: 19.076,
  longitude: 72.8777,
  locationLabel: "Mumbai, Maharashtra, India",
  ayanamsa_type: "kp",
  sourceMode: "manual",
};

export default function MatchForm({ onSubmit, isLoading }: MatchFormProps) {
  const { primaryProfile } = useUser();

  const [personA, setPersonA] = useState<PartnerDraft>(() =>
    buildPartnerAFromProfile(primaryProfile as ProfileLike | null)
  );
  const [personB, setPersonB] = useState<PartnerDraft>(DEFAULT_PARTNER_B);
  const [formError, setFormError] = useState<string | null>(null);

  const sanitizeNum = (val: unknown, fallback: number) => {
    const num = Number(val);
    return Number.isFinite(num) ? num : fallback;
  };

  const handleLoadSampleCouple = () => {
    setFormError(null);
    setPersonA({
      name: "Aarav Sharma",
      gender: "Male",
      date: "1995-08-15",
      time: "09:30",
      timezoneOffset: 5.5,
      latitude: 28.6139,
      longitude: 77.209,
      locationLabel: "New Delhi, Delhi, India",
      ayanamsa_type: "kp",
      sourceMode: "manual",
    });
    setPersonB({
      name: "Maya Lin",
      gender: "Female",
      date: "1996-11-03",
      time: "18:45",
      timezoneOffset: -5,
      latitude: 40.7128,
      longitude: -74.006,
      locationLabel: "New York, United States",
      ayanamsa_type: "kp",
      sourceMode: "manual",
    });
  };

  const handleSwapPartners = () => {
    setPersonA(personB);
    setPersonB(personA);
  };

  const handleResyncPrimary = () => {
    if (!primaryProfile) return;
    setFormError(null);
    setPersonA(buildPartnerAFromProfile(primaryProfile as ProfileLike));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!personA.name.trim() || !personB.name.trim()) {
      setFormError("Please enter names for both Partner 1 and Partner 2.");
      return;
    }

    if (!personA.date || !personA.time || !personB.date || !personB.time) {
      setFormError("Birth date and birth time are required for both partners.");
      return;
    }

    const utcA = convertLocalToUtcParts(
      personA.date,
      personA.time,
      personA.timezoneOffset
    );
    const utcB = convertLocalToUtcParts(
      personB.date,
      personB.time,
      personB.timezoneOffset
    );

    const payloadA: BirthDataPayload = {
      name: personA.name.trim().slice(0, 100),
      gender: personA.gender,
      year: sanitizeNum(utcA.year, 1995),
      month: sanitizeNum(utcA.month, 1),
      day: sanitizeNum(utcA.day, 1),
      utc_hour: sanitizeNum(utcA.utc_hour, 12),
      utc_minute: sanitizeNum(utcA.utc_minute, 0),
      latitude: sanitizeNum(personA.latitude, 28.6139),
      longitude: sanitizeNum(personA.longitude, 77.209),
      ayanamsa_type: personA.ayanamsa_type,
      preferred_system: personA.ayanamsa_type,
    };

    const payloadB: BirthDataPayload = {
      name: personB.name.trim().slice(0, 100),
      gender: personB.gender,
      year: sanitizeNum(utcB.year, 1996),
      month: sanitizeNum(utcB.month, 1),
      day: sanitizeNum(utcB.day, 1),
      utc_hour: sanitizeNum(utcB.utc_hour, 12),
      utc_minute: sanitizeNum(utcB.utc_minute, 0),
      latitude: sanitizeNum(personB.latitude, 19.076),
      longitude: sanitizeNum(personB.longitude, 72.8777),
      ayanamsa_type: personB.ayanamsa_type,
      preferred_system: personB.ayanamsa_type,
    };

    onSubmit({
      person_a: payloadA,
      person_b: payloadB,
    });
  };

  if (isLoading) {
    return (
      <OsWindow
        title="SYNASTRY-ENGINE.PROCESS"
        badge="COMPUTING EPHEMERIS"
        variant="cobalt"
        stacked
        className="w-full max-w-2xl mx-auto"
      >
        <div className="py-10 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 border-[2px] border-white border-t-transparent rounded-full animate-spin" />
          <div className="space-y-1.5">
            <p className="font-mono text-sm font-bold uppercase tracking-widest text-white">
              Calculating 36-Guna Ashtakoot &amp; Midpoint Composite Chart...
            </p>
            <p className="font-mono text-xs text-white/75">
              Aligning Moon Nakshatras, KP 7th Cusp Sub-Lords, and Elemental Synastry.
            </p>
          </div>
        </div>
      </OsWindow>
    );
  }

  const renderTimezoneOptions = (currentValue: number) => {
    const hasExactMatch = TIMEZONE_OPTIONS.some(
      (tz) => Math.abs(tz.offsetHours - currentValue) < 0.01
    );
    return (
      <>
        {!hasExactMatch && (
          <option value={currentValue}>
            UTC{currentValue >= 0 ? "+" : ""}
            {currentValue}h — Custom Profile Offset
          </option>
        )}
        {TIMEZONE_OPTIONS.map((tz) => (
          <option key={tz.label} value={tz.offsetHours}>
            {tz.label}
          </option>
        ))}
      </>
    );
  };

  const renderPartnerPanel = (
    person: PartnerDraft,
    setPerson: React.Dispatch<React.SetStateAction<PartnerDraft>>,
    partnerNum: 1 | 2
  ) => {
    const isPartnerOne = partnerNum === 1;
    const isUtcLocked = person.timezoneOffset === 0;
    const utcPreview = convertLocalToUtcParts(
      person.date,
      person.time,
      person.timezoneOffset
    );

    return (
      <OsWindow
        title={`PARTNER_0${partnerNum}.NATAL_DATA`}
        badge={
          isPartnerOne
            ? person.sourceMode === "legacy-utc"
              ? "UTC PROFILE"
              : primaryProfile
              ? "SYNCED PROFILE"
              : "QUERENT"
            : "TARGET CHART"
        }
        variant="white"
        stacked
        headerRight={
          isPartnerOne && primaryProfile ? (
            <button
              type="button"
              onClick={handleResyncPrimary}
              className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-[#E8EFFA] hover:bg-[#DCE7F9] text-[#003F91] border border-[#0D1117] cursor-pointer"
              title="Re-sync from saved primary profile"
            >
              Sync Profile
            </button>
          ) : undefined
        }
        className="w-full"
      >
        <div className="space-y-4">
          {isPartnerOne && person.sourceMode === "legacy-utc" && (
            <div className="bg-[#FFF8E6] border-[1.5px] border-[#C97A00] px-3 py-2 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#C97A00] shrink-0 mt-0.5" />
              <p className="font-mono text-[11px] text-[#0D1117] leading-snug">
                Legacy UTC profile detected: time prefilled in{" "}
                <span className="font-bold">UTC+00:00</span> so no duplicate 5h30m
                offset is subtracted.
              </p>
            </div>
          )}

          {isPartnerOne && person.sourceMode === "local" && (
            <div className="bg-[#E8EFFA] border-[1.5px] border-[#003F91] px-3 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#003F91] shrink-0" />
              <p className="font-mono text-[11px] text-[#003F91] font-bold">
                Prefilled from your saved local birth time &amp; timezone.
              </p>
            </div>
          )}

          {/* Name & Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1">
                Partner {partnerNum} Name
              </label>
              <input
                type="text"
                required
                value={person.name}
                onChange={(e) =>
                  setPerson((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder={isPartnerOne ? "e.g. Aarav Sharma" : "e.g. Maya Lin"}
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2 font-sans text-sm text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1">
                Gender
              </label>
              <select
                value={person.gender}
                onChange={(e) =>
                  setPerson((prev) => ({
                    ...prev,
                    gender: normalizeGender(e.target.value),
                  }))
                }
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-2.5 py-2 font-mono text-xs sm:text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Birth Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#003F91]" />
                Birth Date
              </label>
              <input
                type="date"
                required
                value={person.date}
                onChange={(e) =>
                  setPerson((prev) => ({
                    ...prev,
                    date: e.target.value,
                    sourceMode: "manual",
                  }))
                }
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2 font-mono text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              />
            </div>

            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#003F91]" />
                {isUtcLocked ? "Birth Time (UTC)" : "Birth Time (Local)"}
              </label>
              <input
                type="time"
                required
                value={person.time}
                onChange={(e) =>
                  setPerson((prev) => ({
                    ...prev,
                    time: e.target.value,
                    sourceMode: "manual",
                  }))
                }
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2 font-mono text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              />
            </div>
          </div>

          {/* Location Picker (placed above Timezone/Ayanamsa so dropdown stays cleanly inside OsWindow bounds) */}
          <div className="pt-2 border-t-[1.5px] border-[#E2E6EE]">
            <LocationPicker
              latitude={person.latitude}
              longitude={person.longitude}
              initialQuery={person.locationLabel}
              label={`Partner ${partnerNum} Birth City`}
              onChange={(lat, lon, displayName, countryCode) => {
                setPerson((prev) => ({
                  ...prev,
                  latitude: lat,
                  longitude: lon,
                  locationLabel: displayName ?? prev.locationLabel,
                  timezoneOffset:
                    displayName || countryCode
                      ? estimateTimezoneOffset(lon, countryCode, lat)
                      : prev.timezoneOffset,
                }));
              }}
            />
          </div>

          {/* Timezone & Ayanamsa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#003F91]" />
                Timezone
              </label>
              <select
                value={person.timezoneOffset}
                onChange={(e) =>
                  setPerson((prev) => ({
                    ...prev,
                    timezoneOffset: parseFloat(e.target.value),
                    sourceMode: "manual",
                  }))
                }
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-2.5 py-2 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              >
                {renderTimezoneOptions(person.timezoneOffset)}
              </select>
            </div>

            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#003F91]" />
                Ayanamsa
              </label>
              <select
                value={person.ayanamsa_type}
                onChange={(e) =>
                  setPerson((prev) => ({
                    ...prev,
                    ayanamsa_type: normalizeAyanamsa(e.target.value),
                  }))
                }
                className="w-full bg-white border-[1.5px] border-[#0D1117] px-2.5 py-2 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              >
                <option value="kp">KP (Placidus Sub-Lord)</option>
                <option value="lahiri">Lahiri (Chitra Paksha)</option>
                <option value="raman">B.V. Raman</option>
              </select>
            </div>
          </div>

          {/* Deterministic UTC Conversion Telemetry Preview */}
          <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="text-[#0D1117]/75 uppercase flex items-center gap-1">
              <Users className="w-3 h-3 text-[#003F91]" />
              Resolved Ephemeris UTC:
            </span>
            <span className="font-bold text-[#003F91]">
              {utcPreview.year}-{String(utcPreview.month).padStart(2, "0")}-
              {String(utcPreview.day).padStart(2, "0")}{" "}
              {String(utcPreview.utc_hour).padStart(2, "0")}:
              {String(utcPreview.utc_minute).padStart(2, "0")} UTC
            </span>
          </div>
        </div>
      </OsWindow>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-6xl mx-auto space-y-6">
      {/* Retro-OS Synastry Workstation Header */}
      <OsWindow
        title="SYNASTRY-ENGINE.EXE"
        badge="DETERMINISTIC MATCHMAKING"
        variant="cobalt"
        stacked
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
              <Heart className="w-5 h-5 text-white fill-white/20" />
              Vedic Ashtakoot &amp; KP Synastry Matrix
            </h1>
            <p className="font-mono text-xs text-white/85 max-w-2xl">
              Compare two natal ephemeris charts across 36 Vedic Gunas, Elemental
              Social Trust, KP 7th-Cusp Sub-Lords, and Composite Midpoint Geometry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <OsButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleLoadSampleCouple}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#003F91]" />
              Sample Couple
            </OsButton>
            <OsButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleSwapPartners}
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#003F91]" />
              Swap P1 ⇄ P2
            </OsButton>
          </div>
        </div>
      </OsWindow>

      {formError && (
        <div className="bg-[#FFF5F5] border-[1.5px] border-[#C82333] p-3.5 shadow-[3px_3px_0px_#C82333] flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#C82333] shrink-0" />
          <p className="font-mono text-xs font-bold text-[#C82333]">{formError}</p>
        </div>
      )}

      {/* Dual Partner Input Windows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {renderPartnerPanel(personA, setPersonA, 1)}
        {renderPartnerPanel(personB, setPersonB, 2)}
      </div>

      {/* Submit Action Dock */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[4px_4px_0px_#0D1117]">
        <div className="font-mono text-xs text-[#0D1117]/80">
          <span className="font-bold text-[#003F91] uppercase">Ready:</span>{" "}
          {personA.name || "Partner 1"} ({personA.timezoneOffset >= 0 ? "+" : ""}
          {personA.timezoneOffset}h) × {personB.name || "Partner 2"} (
          {personB.timezoneOffset >= 0 ? "+" : ""}
          {personB.timezoneOffset}h)
        </div>
        <OsButton
          type="submit"
          variant="cobalt"
          size="lg"
          disabled={isLoading}
          className="w-full sm:w-auto"
        >
          Generate Match Report →
        </OsButton>
      </div>
    </form>
  );
}
