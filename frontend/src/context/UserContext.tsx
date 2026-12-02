/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

export interface Match {
  id: string;
  name: string;
  overall_score: number;
  report: any;
  personInfo: any;
  date_saved: string;
}

interface UserContextType {
  primaryProfile: any | null;
  setPrimaryProfile: (profile: any) => void;
  clearPrimaryProfile: () => void;
  savedMatches: Match[];
  saveMatch: (match: Match) => void;
  removeMatch: (id: string) => void;
  isHydrated: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const PROFILE_STORAGE_KEY = "astro_naught_profile";
const MATCHES_STORAGE_KEY = "astro_naught_matches";

function getMatchDedupeKey(match: Match): string {
  const normName = String(match?.name || "").trim().toLowerCase();
  const y = match?.personInfo?.year ?? "";
  const m = match?.personInfo?.month ?? "";
  const d = match?.personInfo?.day ?? "";
  if (normName && y && m && d) {
    return `${normName}::${y}-${m}-${d}`;
  }
  return String(match?.id || normName);
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [primaryProfile, setPrimaryProfileState] = useState<any | null>(null);
  const [savedMatches, setSavedMatchesState] = useState<Match[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (storedProfile) {
        setPrimaryProfileState(JSON.parse(storedProfile));
      }

      const storedMatches = localStorage.getItem(MATCHES_STORAGE_KEY);
      if (storedMatches) {
        const parsed = JSON.parse(storedMatches);
        if (Array.isArray(parsed)) {
          // Deduplicate any legacy duplicates cleanly
          const map = new Map<string, Match>();
          for (const item of parsed) {
            map.set(getMatchDedupeKey(item), item);
          }
          const deduped = Array.from(map.values()).sort(
            (a, b) => b.overall_score - a.overall_score
          );
          setSavedMatchesState(deduped);
        }
      }
    } catch (e) {
      console.error("Failed to parse local storage data", e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setPrimaryProfile = (profile: any) => {
    setPrimaryProfileState(profile);
    try {
      if (profile) {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      } else {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      }
    } catch (e) {
      console.error("Failed to persist primary profile", e);
    }
  };

  const clearPrimaryProfile = () => {
    setPrimaryProfile(null);
  };

  const saveMatch = (match: Match) => {
    setSavedMatchesState((prev) => {
      const newKey = getMatchDedupeKey(match);
      const filtered = prev.filter(
        (existing) =>
          existing.id !== match.id && getMatchDedupeKey(existing) !== newKey
      );
      const updated = [match, ...filtered].sort(
        (a, b) => b.overall_score - a.overall_score
      );
      try {
        localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to persist matches", e);
      }
      return updated;
    });
  };

  const removeMatch = (id: string) => {
    setSavedMatchesState((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to update matches", e);
      }
      return updated;
    });
  };

  return (
    <UserContext.Provider
      value={{
        primaryProfile,
        setPrimaryProfile,
        clearPrimaryProfile,
        savedMatches,
        saveMatch,
        removeMatch,
        isHydrated,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
