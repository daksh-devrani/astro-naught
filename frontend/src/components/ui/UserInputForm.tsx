/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef } from "react";
import {
  MapPin,
  Calendar,
  Clock,
  Loader2,
  Globe,
  Compass,
  Edit3,
  Search,
  Sparkles,
} from "lucide-react";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import {
  TIMEZONE_OPTIONS,
  convertLocalToUtcParts,
  estimateTimezoneOffset,
} from "@/lib/api";

interface UserFormProps {
  onSubmit: (data: any) => void;
  isLoading: boolean;
  initialValues?: any;
}

const DEMO_PRESETS = [
  {
    label: "Demo: Delhi (1995)",
    name: "Aarav Sharma",
    gender: "Male",
    date: "1995-08-15",
    time: "09:30",
    latitude: "28.6139",
    longitude: "77.2090",
    locationName: "New Delhi, Delhi, India",
    timezoneOffset: 5.5,
    ayanamsa_type: "kp",
  },
  {
    label: "Demo: New York (1992)",
    name: "Maya Lin",
    gender: "Female",
    date: "1992-11-03",
    time: "18:45",
    latitude: "40.7128",
    longitude: "-74.0060",
    locationName: "New York, United States",
    timezoneOffset: -5,
    ayanamsa_type: "kp",
  },
  {
    label: "Demo: London (1998)",
    name: "Oliver Grant",
    gender: "Male",
    date: "1998-06-14",
    time: "14:15",
    latitude: "51.5072",
    longitude: "-0.1276",
    locationName: "London, United Kingdom",
    timezoneOffset: 0,
    ayanamsa_type: "lahiri",
  },
];

export default function UserInputForm({
  onSubmit,
  isLoading,
  initialValues,
}: UserFormProps) {
  const [formData, setFormData] = useState({
    name: initialValues?.name || "",
    gender: initialValues?.gender || "Male",
    date: initialValues?.local_date || initialValues?.date || "",
    time: initialValues?.local_time || initialValues?.time || "",
    latitude: initialValues?.latitude ? String(initialValues.latitude) : "",
    longitude: initialValues?.longitude ? String(initialValues.longitude) : "",
    ayanamsa_type: initialValues?.ayanamsa_type || "kp",
    timezoneOffset:
      initialValues?.timezone_offset !== undefined
        ? Number(initialValues.timezone_offset)
        : 5.5,
  });

  const [locationSearch, setLocationSearch] = useState(
    initialValues?.location_name || initialValues?.locationName || ""
  );
  const [selectedLocString, setSelectedLocString] = useState(
    initialValues?.location_name || initialValues?.locationName || ""
  );
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [manualCoords, setManualCoords] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Worldwide Nominatim Geocoding (no countrycodes restriction)
  useEffect(() => {
    const fetchLocations = async () => {
      if (manualCoords) return;
      if (locationSearch.trim().length < 3) {
        setSuggestions([]);
        return;
      }
      if (
        formData.latitude &&
        formData.longitude &&
        locationSearch === selectedLocString
      ) {
        return;
      }

      setIsSearchingLocation(true);
      setLocationError("");

      try {
        const query = encodeURIComponent(locationSearch.trim());
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=json&addressdetails=1&limit=6`
        );
        if (!res.ok) throw new Error("Location API Error");

        const data = await res.json();
        setSuggestions(Array.isArray(data) ? data : []);
        setShowSuggestions(true);

        if (!data || data.length === 0) {
          setLocationError("No locations found. Try another city or toggle Lat/Lon.");
        }
      } catch {
        setLocationError("Geocoding service unavailable. Use manual Lat/Lon mode.");
      } finally {
        setIsSearchingLocation(false);
      }
    };

    const timeoutId = setTimeout(fetchLocations, 550);
    return () => clearTimeout(timeoutId);
  }, [
    locationSearch,
    formData.latitude,
    formData.longitude,
    selectedLocString,
    manualCoords,
  ]);

  const handleSelectLocation = (place: any) => {
    const latNum = parseFloat(place.lat);
    const lonNum = parseFloat(place.lon);
    const address = place.address || {};
    const city =
      address.city ||
      address.town ||
      address.village ||
      address.state_district ||
      address.county ||
      place.name ||
      "";
    const state = address.state || "";
    const country = address.country || "";

    const cleanName =
      [city, state, country].filter(Boolean).join(", ") || place.display_name;

    const autoTz = estimateTimezoneOffset(
      lonNum,
      address.country_code,
      latNum
    );

    setFormData((prev) => ({
      ...prev,
      latitude: place.lat,
      longitude: place.lon,
      timezoneOffset: autoTz,
    }));

    setSelectedLocString(cleanName);
    setLocationSearch(cleanName);
    setShowSuggestions(false);
    setSuggestions([]);
    setLocationError("");
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocationSearch(e.target.value);
    setSelectedLocString("");
    if (formData.latitude) {
      setFormData((prev) => ({ ...prev, latitude: "", longitude: "" }));
    }
  };

  const applyPreset = (preset: (typeof DEMO_PRESETS)[number]) => {
    setFormData({
      name: preset.name,
      gender: preset.gender,
      date: preset.date,
      time: preset.time,
      latitude: preset.latitude,
      longitude: preset.longitude,
      ayanamsa_type: preset.ayanamsa_type,
      timezoneOffset: preset.timezoneOffset,
    });
    setLocationSearch(preset.locationName);
    setSelectedLocString(preset.locationName);
    setShowSuggestions(false);
    setLocationError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.date ||
      !formData.time ||
      !formData.latitude ||
      !formData.longitude
    ) {
      setLocationError(
        "Please enter birth date, time, and pick a location or coordinates."
      );
      return;
    }

    const lat = parseFloat(formData.latitude);
    const lon = parseFloat(formData.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      setLocationError("Invalid coordinates.");
      return;
    }

    const utc = convertLocalToUtcParts(
      formData.date,
      formData.time,
      formData.timezoneOffset
    );

    const payload = {
      name: formData.name.trim() || "Seeker",
      gender: formData.gender,
      year: utc.year,
      month: utc.month,
      day: utc.day,
      utc_hour: utc.utc_hour,
      utc_minute: utc.utc_minute,
      latitude: lat,
      longitude: lon,
      ayanamsa_type: formData.ayanamsa_type.toLowerCase(),
      preferred_system: formData.ayanamsa_type.toLowerCase(),
      // Preserved UI metadata
      local_date: formData.date,
      local_time: formData.time,
      timezone_offset: formData.timezoneOffset,
      location_name: locationSearch || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    };

    onSubmit(payload);
  };

  return (
    <OsWindow
      title="BIRTH-CHART-ENGINE.FORM"
      badge="GLOBAL EPHEMERIS"
      variant="white"
      stacked
      className="w-full max-w-xl mx-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Quick Demo Presets */}
        <div className="bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#003F91] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Quick-Load Sample Profiles
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 bg-white hover:bg-[#E8EFFA] border border-[#0D1117] font-mono text-[11px] font-bold text-[#0D1117] cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Name & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-sans text-sm text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              placeholder="e.g. Aarav Sharma"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5">
              Gender
            </label>
            <select
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-mono text-xs sm:text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              value={formData.gender}
              onChange={(e) =>
                setFormData({ ...formData, gender: e.target.value })
              }
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        {/* Local Date & Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#003F91]" /> Birth Date
            </label>
            <input
              type="date"
              required
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-mono text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#003F91]" /> Birth Time (Local)
            </label>
            <input
              type="time"
              required
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-mono text-sm text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            />
          </div>
        </div>

        {/* Worldwide City Search or Manual Lat/Lon */}
        <div className="pt-2 border-t-[1.5px] border-[#E2E6EE] relative" ref={dropdownRef}>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#003F91]" />
              {manualCoords ? "Coordinates (Lat / Lon)" : "Birth City (Worldwide)"}
              {isSearchingLocation && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#003F91]" />
              )}
            </label>

            <button
              type="button"
              onClick={() => setManualCoords((prev) => !prev)}
              className="font-mono text-[10px] font-bold uppercase text-[#003F91] hover:underline flex items-center gap-1 cursor-pointer"
            >
              {manualCoords ? (
                <>
                  <Search className="w-3 h-3" /> City Search
                </>
              ) : (
                <>
                  <Edit3 className="w-3 h-3" /> Manual Lat/Lon
                </>
              )}
            </button>
          </div>

          {!manualCoords ? (
            <>
              <input
                type="text"
                required={!formData.latitude}
                className={`w-full bg-white border-[1.5px] px-3 py-2.5 font-sans text-sm text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003F91] ${
                  formData.latitude ? "border-[#0E8A5F]" : "border-[#0D1117]"
                }`}
                placeholder="Type any city globally... (e.g. Mumbai, London, Tokyo)"
                value={locationSearch}
                onChange={handleLocationChange}
              />
              {formData.latitude && !showSuggestions && (
                <p className="font-mono text-[11px] text-[#0E8A5F] font-bold mt-1.5">
                  ✓ Locked: {parseFloat(formData.latitude).toFixed(4)}°,{" "}
                  {parseFloat(formData.longitude).toFixed(4)}°
                </p>
              )}

              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-50 w-full mt-1 bg-white border-[1.5px] border-[#0D1117] shadow-[4px_4px_0px_#0D1117] max-h-60 overflow-y-auto">
                  {suggestions.map((place, i) => (
                    <li
                      key={place.place_id || i}
                      onClick={() => handleSelectLocation(place)}
                      className="px-3.5 py-2.5 hover:bg-[#E8EFFA] cursor-pointer border-b border-[#E2E6EE] last:border-b-0"
                    >
                      <p className="font-mono text-xs font-bold text-[#0D1117]">
                        {place.address?.city ||
                          place.address?.town ||
                          place.address?.village ||
                          place.address?.state_district ||
                          place.name}
                        {place.address?.country && (
                          <span className="ml-1.5 text-[#003F91]">
                            · {place.address.country}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">
                        {place.display_name}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] text-slate-600 mb-1">
                  Latitude (-90 to 90)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={formData.latitude}
                  onChange={(e) => {
                    const latStr = e.target.value;
                    setFormData((prev) => ({ ...prev, latitude: latStr }));
                  }}
                  placeholder="28.6139"
                  className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2 font-mono text-xs text-[#0D1117]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-slate-600 mb-1">
                  Longitude (-180 to 180)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={formData.longitude}
                  onChange={(e) => {
                    const lonStr = e.target.value;
                    const lonNum = parseFloat(lonStr);
                    const latNum = parseFloat(formData.latitude);
                    setFormData((prev) => ({
                      ...prev,
                      longitude: lonStr,
                      timezoneOffset: Number.isFinite(lonNum)
                        ? estimateTimezoneOffset(
                            lonNum,
                            undefined,
                            Number.isFinite(latNum) ? latNum : undefined
                          )
                        : prev.timezoneOffset,
                    }));
                  }}
                  placeholder="77.2090"
                  className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2 font-mono text-xs text-[#0D1117]"
                />
              </div>
            </div>
          )}

          {locationError && (
            <p className="font-mono text-xs text-[#C82333] font-bold mt-1.5">
              ⚠ {locationError}
            </p>
          )}
        </div>

        {/* Timezone & Ayanamsa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#003F91]" /> Birth Timezone
            </label>
            <select
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              value={formData.timezoneOffset}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  timezoneOffset: parseFloat(e.target.value),
                })
              }
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.label} value={tz.offsetHours}>
                  {tz.label}
                </option>
              ))}
            </select>
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              Auto-estimated on city select; adjust for DST if needed.
            </p>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117] mb-1.5 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#003F91]" /> Ayanamsa System
            </label>
            <select
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-3 py-2.5 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              value={formData.ayanamsa_type}
              onChange={(e) =>
                setFormData({ ...formData, ayanamsa_type: e.target.value })
              }
            >
              <option value="kp">KP (Krishnamurti Paddhati · Placidus)</option>
              <option value="lahiri">Lahiri (Chitra Paksha · Whole Sign)</option>
              <option value="raman">B.V. Raman Ayanamsa</option>
            </select>
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              {formData.ayanamsa_type === "kp"
                ? "Placidus cusps for Sub-Lord timing."
                : "Sidereal Whole Sign house system."}
            </p>
          </div>
        </div>

        <OsButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Computing Ephemeris..." : "Compute Birth Chart →"}
        </OsButton>
      </form>
    </OsWindow>
  );
}
