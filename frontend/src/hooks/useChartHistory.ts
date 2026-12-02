/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useSyncExternalStore } from "react";

export interface SavedChart {
  id: string;
  name: string;
  gender: string;
  date: string;
  time: string;
  local_date?: string;
  local_time?: string;
  timezone_offset?: number;
  year: number;
  month: number;
  day: number;
  utc_hour: number;
  utc_minute: number;
  latitude: number | string;
  longitude: number | string;
  locationName?: string;
  location_name?: string;
  ayanamsa_type: string;
  preferred_system?: string;
  timestamp: number;
}

const STORAGE_KEY = "astro_naught_history";
const MAX_HISTORY = 30;
const EMPTY_HISTORY: SavedChart[] = [];

let cachedRaw: string | null = null;
let cachedParsed: SavedChart[] = EMPTY_HISTORY;
const listeners = new Set<() => void>();

function formatFallbackDate(chart: Partial<SavedChart>): string {
  if (chart.local_date) return chart.local_date;
  if (chart.date) return chart.date;
  if (chart.year && chart.month && chart.day) {
    return `${chart.year}-${String(chart.month).padStart(2, "0")}-${String(
      chart.day
    ).padStart(2, "0")}`;
  }
  return "";
}

function formatFallbackTime(chart: Partial<SavedChart>): string {
  if (chart.local_time) return chart.local_time;
  if (chart.time) return chart.time;
  if (chart.utc_hour !== undefined && chart.utc_minute !== undefined) {
    return `${String(Math.floor(Number(chart.utc_hour))).padStart(
      2,
      "0"
    )}:${String(Math.floor(Number(chart.utc_minute))).padStart(2, "0")}`;
  }
  return "";
}

function getSnapshot(): SavedChart[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_HISTORY;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_HISTORY;
      return cachedParsed;
    }
    cachedParsed = parsed.map((c: any) => ({
      ...c,
      date: formatFallbackDate(c),
      time: formatFallbackTime(c),
      local_date: c.local_date || formatFallbackDate(c),
      local_time: c.local_time || formatFallbackTime(c),
    }));
    return cachedParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getServerSnapshot(): SavedChart[] {
  return EMPTY_HISTORY;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function writeHistory(next: SavedChart[]) {
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
  } catch (err) {
    console.error("Failed to save chart history", err);
  }
  listeners.forEach((cb) => cb());
}

export function useChartHistory() {
  const history = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const saveChart = (chart: Partial<SavedChart> & { name: string }) => {
    const current = getSnapshot();
    const filtered = current.filter(
      (c) => c.name.toLowerCase() !== chart.name.toLowerCase()
    );

    const dateVal = formatFallbackDate(chart);
    const timeVal = formatFallbackTime(chart);

    const newChart: SavedChart = {
      id: chart.name.toLowerCase(),
      name: chart.name,
      gender: chart.gender || "Male",
      date: dateVal,
      time: timeVal,
      local_date: chart.local_date || dateVal,
      local_time: chart.local_time || timeVal,
      timezone_offset: chart.timezone_offset ?? 5.5,
      year: Number(chart.year) || 1995,
      month: Number(chart.month) || 1,
      day: Number(chart.day) || 1,
      utc_hour: Number(chart.utc_hour ?? 12),
      utc_minute: Number(chart.utc_minute ?? 0),
      latitude: chart.latitude ?? 28.6139,
      longitude: chart.longitude ?? 77.209,
      locationName: chart.locationName || chart.location_name,
      location_name: chart.location_name || chart.locationName,
      ayanamsa_type: (chart.ayanamsa_type || "kp").toLowerCase(),
      preferred_system: (
        chart.preferred_system ||
        chart.ayanamsa_type ||
        "kp"
      ).toLowerCase(),
      timestamp: Date.now(),
    };

    const updated = [newChart, ...filtered].slice(0, MAX_HISTORY);
    writeHistory(updated);
  };

  const removeChart = (id: string) => {
    const current = getSnapshot();
    const updated = current.filter((c) => c.id !== id);
    writeHistory(updated);
  };

  return { history, saveChart, removeChart };
}
