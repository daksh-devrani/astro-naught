/* eslint-disable @typescript-eslint/no-explicit-any */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export interface TimezoneOption {
  label: string;
  shortLabel: string;
  value: number;
  offsetHours: number;
  offset: number;
}

const RAW_TIMEZONES: Array<[string, string, number]> = [
  ["UTC+05:30 — IST (India / Sri Lanka)", "UTC+05:30 IST", 5.5],
  ["UTC+00:00 — GMT / UTC (London / Lisbon)", "UTC+00:00 GMT", 0],
  ["UTC-05:00 — EST (New York / Toronto)", "UTC-05:00 EST", -5],
  ["UTC-04:00 — EDT (US East Daylight)", "UTC-04:00 EDT", -4],
  ["UTC-06:00 — CST (Chicago / Mexico City)", "UTC-06:00 CST", -6],
  ["UTC-07:00 — MST / PDT (Denver / LA Summer)", "UTC-07:00 MST", -7],
  ["UTC-08:00 — PST (Los Angeles / Vancouver)", "UTC-08:00 PST", -8],
  ["UTC+01:00 — CET (Paris / Berlin / Rome)", "UTC+01:00 CET", 1],
  ["UTC+02:00 — EET / CEST (Cairo / Athens)", "UTC+02:00 EET", 2],
  ["UTC+03:00 — MSK / AST (Moscow / Riyadh)", "UTC+03:00 AST", 3],
  ["UTC+04:00 — GST (Dubai / Abu Dhabi)", "UTC+04:00 GST", 4],
  ["UTC+06:00 — BST (Dhaka / Almaty)", "UTC+06:00 BST", 6],
  ["UTC+07:00 — ICT (Bangkok / Jakarta)", "UTC+07:00 ICT", 7],
  ["UTC+08:00 — SGT / CST (Singapore / Beijing)", "UTC+08:00 SGT", 8],
  ["UTC+09:00 — JST / KST (Tokyo / Seoul)", "UTC+09:00 JST", 9],
  ["UTC+10:00 — AEST (Sydney / Melbourne)", "UTC+10:00 AEST", 10],
  ["UTC+12:00 — NZST (Auckland)", "UTC+12:00 NZST", 12],
  ["UTC-03:00 — BRT (Sao Paulo / Buenos Aires)", "UTC-03:00 BRT", -3],
];

export const TIMEZONE_OPTIONS: TimezoneOption[] = RAW_TIMEZONES.map(
  ([label, shortLabel, offset]) => ({
    label,
    shortLabel,
    value: offset,
    offsetHours: offset,
    offset,
  })
);

export function estimateTimezoneOffset(
  longitude: number,
  countryCode?: string,
  latitude?: number
): number {
  const cc = (countryCode || "").toLowerCase();
  if (cc === "in" || cc === "lk") return 5.5;
  if (cc === "gb" || cc === "pt" || cc === "ie") return 0;
  if (cc === "ae" || cc === "om") return 4;
  if (cc === "sg" || cc === "cn" || cc === "hk" || cc === "tw" || cc === "my") return 8;
  if (cc === "jp" || cc === "kr") return 9;
  if (cc === "de" || cc === "fr" || cc === "it" || cc === "es" || cc === "nl" || cc === "ch") return 1;
  if (cc === "au") return longitude > 140 ? 10 : 8;

  if (
    latitude !== undefined &&
    latitude >= 6 &&
    latitude <= 37 &&
    longitude >= 68 &&
    longitude <= 98
  ) {
    return 5.5;
  }

  const rawHours = Math.round(longitude / 15);
  const clamped = Math.max(-8, Math.min(12, rawHours));
  const match = TIMEZONE_OPTIONS.find((tz) => tz.offsetHours === clamped);
  if (match) return match.offsetHours;

  return TIMEZONE_OPTIONS.reduce((best, curr) =>
    Math.abs(curr.offsetHours - rawHours) < Math.abs(best.offsetHours - rawHours)
      ? curr
      : best
  ).offsetHours;
}

export function convertLocalToUtcParts(
  dateStr: string,
  timeStr: string,
  offsetHours = 5.5
): {
  year: number;
  month: number;
  day: number;
  utc_hour: number;
  utc_minute: number;
} {
  if (!dateStr || !timeStr) {
    return { year: 1995, month: 1, day: 1, utc_hour: 12, utc_minute: 0 };
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  const offsetMinutes = Math.round(
    (Number.isFinite(offsetHours) ? offsetHours : 5.5) * 60
  );
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - offsetMinutes * 60_000;
  const d = new Date(utcMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    utc_hour: d.getUTCHours(),
    utc_minute: d.getUTCMinutes(),
  };
}

export const localToUtc = convertLocalToUtcParts;

export function utcToLocal(
  year: number,
  month: number,
  day: number,
  utcHour: number,
  utcMinute: number,
  offsetHours: number
): { date: string; time: string } {
  const offsetMinutes = Math.round(
    (Number.isFinite(offsetHours) ? offsetHours : 0) * 60
  );
  const localMs =
    Date.UTC(year, month - 1, day, Math.floor(utcHour), Math.floor(utcMinute)) +
    offsetMinutes * 60_000;
  const d = new Date(localMs);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const min = String(d.getUTCMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
}

export interface BirthDataPayload {
  name: string;
  gender: string;
  year: number;
  month: number;
  day: number;
  utc_hour: number;
  utc_minute: number;
  latitude: number;
  longitude: number;
  ayanamsa_type: string;
  preferred_system: string;
}

export interface SavedProfile extends BirthDataPayload {
  local_date?: string;
  local_time?: string;
  timezone_offset?: number;
  location_name?: string;
}

/**
 * Strips UI-only metadata before sending a profile to FastAPI BirthData endpoints.
 */
export function toBirthDataPayload(profile: any): BirthDataPayload {
  return {
    name: String(profile?.name || "Seeker").slice(0, 100),
    gender: ["Male", "Female", "Other"].includes(profile?.gender)
      ? profile.gender
      : "Male",
    year: Number(profile?.year) || 1995,
    month: Number(profile?.month) || 1,
    day: Number(profile?.day) || 1,
    utc_hour: Number.isFinite(Number(profile?.utc_hour))
      ? Number(profile.utc_hour)
      : 12,
    utc_minute: Number.isFinite(Number(profile?.utc_minute))
      ? Number(profile.utc_minute)
      : 0,
    latitude: Number.isFinite(Number(profile?.latitude))
      ? Number(profile.latitude)
      : 28.6139,
    longitude: Number.isFinite(Number(profile?.longitude))
      ? Number(profile.longitude)
      : 77.209,
    ayanamsa_type: String(profile?.ayanamsa_type || "kp").toLowerCase(),
    preferred_system: String(
      profile?.preferred_system || profile?.ayanamsa_type || "kp"
    ).toLowerCase(),
  };
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Client-Platform": "web",
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let errMsg = `API Error (${res.status})`;
    try {
      const body = await res.json();
      errMsg = body.detail || body.error || body.message || errMsg;
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(errMsg);
  }

  return res.json();
}

export async function apiGet<T = any>(
  path: string,
  headers?: Record<string, string>
): Promise<T> {
  return apiFetch<T>(path, { method: "GET", headers });
}

export async function apiPost<T = any>(
  path: string,
  body: unknown,
  headers?: Record<string, string>
): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
    headers,
  });
}

export const ZODIAC_SIGNS = [
  "",
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

export function getSignName(num: number): string {
  return ZODIAC_SIGNS[num] || "Unknown";
}

export function getD10AscendantSign(ascendant: any): number {
  if (!ascendant) return 1;
  if (ascendant.d10_sign_number) return ascendant.d10_sign_number;
  const deg = Number(ascendant.degree || 0) % 360;
  const signNum = Number(ascendant.sign_number || Math.floor(deg / 30) + 1);
  const degInSign = deg % 30;
  const dashamshaIdx = Math.floor(degInSign / 3);
  const isOdd = signNum % 2 !== 0;
  const startSign = isOdd ? signNum : (signNum + 8) % 12 || 12;
  return ((startSign + dashamshaIdx - 1) % 12) + 1;
}

export function mapChartToNorthIndianHouses(
  chartData: any,
  vargaKey: "D1" | "D2" | "D9" | "D10" | "D12" | "D60" = "D1",
  chartSystem: "kp" | "vedic" = "kp"
) {
  if (!chartData || !chartData.ascendant || !chartData.planets) return [];

  const isD1 = vargaKey === "D1";
  let ascendantSignNumber: number;

  if (isD1) {
    ascendantSignNumber = chartData.ascendant.sign_number;
  } else if (vargaKey === "D10") {
    ascendantSignNumber = getD10AscendantSign(chartData.ascendant);
  } else {
    const field = `${vargaKey.toLowerCase()}_sign_number`;
    ascendantSignNumber =
      chartData.ascendant[field] || chartData.ascendant.sign_number;
  }

  const housesArray = [];

  for (let h = 1; h <= 12; h++) {
    const rashiNum = ((ascendantSignNumber + h - 2) % 12) + 1;
    const occupants: any[] = [];

    Object.entries(chartData.planets).forEach(([planetName, pData]: [string, any]) => {
      let planetHouseNum: number;

      if (isD1) {
        planetHouseNum =
          chartSystem === "kp"
            ? pData.house_kp || pData.house
            : pData.house_vedic || pData.house;
      } else {
        const vSignNum =
          pData[`${vargaKey.toLowerCase()}_sign_number`] || pData.sign_number;
        const dist = vSignNum - ascendantSignNumber;
        planetHouseNum = ((dist < 0 ? dist + 12 : dist) % 12) + 1;
      }

      if (planetHouseNum === h) {
        occupants.push({
          name: planetName,
          degree: pData.degree_in_sign,
          isExalted: vargaKey === "D9" ? pData.is_navamsa_exalted : pData.is_exalted,
          isDebilitated:
            vargaKey === "D9" ? pData.is_navamsa_debilitated : pData.is_debilitated,
          isVargottama: vargaKey === "D9" ? pData.is_vargottama : false,
          isPushkara: vargaKey === "D9" ? pData.is_pushkara : false,
        });
      }
    });

    housesArray.push({
      houseNumber: h,
      rashiNumber: rashiNum,
      planets: occupants,
    });
  }

  return housesArray;
}
