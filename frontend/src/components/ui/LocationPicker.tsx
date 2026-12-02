/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef } from "react";
import { Search, MapPin, Edit3, Check } from "lucide-react";

interface LocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (
    lat: number,
    lon: number,
    displayName?: string,
    countryCode?: string
  ) => void;
  label?: string;
  initialQuery?: string;
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange,
  label = "Birth Location",
  initialQuery = "",
}: LocationPickerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState(initialQuery);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialQuery && !query) {
      setQuery(initialQuery);
      setSelectedLabel(initialQuery);
    }
  }, [initialQuery, query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.trim().length > 2 && !manualMode && query !== selectedLabel) {
        setIsSearching(true);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
              query.trim()
            )}&format=json&addressdetails=1&limit=6`
          );
          if (res.ok) {
            const data = await res.json();
            setResults(Array.isArray(data) ? data : []);
            setShowDropdown(true);
          }
        } catch (err) {
          console.error("Geocoding error", err);
        } finally {
          setIsSearching(false);
        }
      } else if (query.trim().length <= 2) {
        setResults([]);
        setShowDropdown(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query, manualMode, selectedLabel]);

  const handleSelectLocation = (place: any) => {
    const addr = place.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.state_district ||
      addr.county ||
      place.name ||
      "";
    const country = addr.country || "";
    const cleanName =
      [city, addr.state, country].filter(Boolean).join(", ") ||
      place.display_name;

    setSelectedLabel(cleanName);
    setQuery(cleanName);
    onChange(
      parseFloat(place.lat),
      parseFloat(place.lon),
      cleanName,
      addr.country_code
    );
    setShowDropdown(false);
  };

  if (manualMode) {
    return (
      <div className="space-y-2 col-span-2 md:col-span-1 lg:col-span-2">
        <div className="flex justify-between items-center mb-1">
          <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117]">
            {label} Coordinates
          </label>
          <button
            type="button"
            onClick={() => setManualMode(false)}
            className="font-mono text-[10px] font-bold text-[#003F91] hover:underline uppercase flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3 h-3" /> Search City
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-mono text-[10px] text-[#0D1117]/70 mb-1">
              Latitude
            </label>
            <input
              type="number"
              step="any"
              value={Number.isFinite(latitude) ? latitude : ""}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onChange(Number.isFinite(v) ? v : 0, longitude);
              }}
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-2.5 py-2 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              required
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] text-[#0D1117]/70 mb-1">
              Longitude
            </label>
            <input
              type="number"
              step="any"
              value={Number.isFinite(longitude) ? longitude : ""}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onChange(latitude, Number.isFinite(v) ? v : 0);
              }}
              className="w-full bg-white border-[1.5px] border-[#0D1117] px-2.5 py-2 font-mono text-xs text-[#0D1117] focus:outline-none focus:ring-2 focus:ring-[#003F91]"
              required
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative col-span-2 md:col-span-1 lg:col-span-2"
      ref={dropdownRef}
    >
      <div className="flex justify-between items-center mb-1">
        <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D1117]">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setManualMode(true)}
          className="font-mono text-[10px] font-bold text-[#003F91] hover:underline uppercase flex items-center gap-1 cursor-pointer"
        >
          <Edit3 className="w-3 h-3" /> Lat/Lon
        </button>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MapPin className="h-4 w-4 text-[#003F91]" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selectedLabel) setSelectedLabel("");
          }}
          onFocus={() => {
            if (results.length > 0) setShowDropdown(true);
          }}
          className="w-full bg-white border-[1.5px] border-[#0D1117] pl-9 pr-8 py-2 font-mono text-xs sm:text-sm text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#003F91]"
          placeholder="Search worldwide city (e.g., Delhi, London, Tokyo)"
        />
        {isSearching && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <div className="w-3.5 h-3.5 border-2 border-[#003F91] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#0D1117]/70">
        <span className="flex items-center gap-1 text-[#0E8A5F] font-bold">
          <Check className="w-3 h-3" />
          {latitude.toFixed(2)}°, {longitude.toFixed(2)}°
        </span>
        <span>Global Nominatim</span>
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border-[1.5px] border-[#0D1117] shadow-[4px_4px_0px_#0D1117] max-h-56 overflow-y-auto">
          {results.map((result: any) => (
            <button
              key={result.place_id}
              type="button"
              onClick={() => handleSelectLocation(result)}
              className="w-full text-left px-3 py-2.5 hover:bg-[#E8EFFA] focus:bg-[#E8EFFA] transition-colors border-b border-[#E2E6EE] last:border-0 flex flex-col cursor-pointer"
            >
              <span className="font-mono text-xs font-bold text-[#0D1117]">
                {result.name || result.display_name.split(",")[0]}
              </span>
              <span className="text-[11px] text-slate-600 truncate">
                {result.display_name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
