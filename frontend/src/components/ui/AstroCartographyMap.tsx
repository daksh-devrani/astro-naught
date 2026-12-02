"use client";

import React, { useMemo, useState } from "react";
import { Compass, Globe, MapPin, Plane, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PlanetaryLine {
  planet: string;
  line_type: string;
  longitude?: number;
  geo_lon?: number;
  x_percent?: number;
  power?: string | number;
  theme?: string;
  favorable_regions?: string[] | string;
}

export interface CartographyProfile {
  element?: string;
  ideal_geography: string;
  vibe: string;
  example_cities: string;
}

export interface AstroCartographyData {
  travel_profile: CartographyProfile;
  settlement_profile: CartographyProfile;
  travel_sign: string;
  settlement_sign: string;
  planetary_lines?: PlanetaryLine[];
}

interface AstroCartographyMapProps {
  cartography: AstroCartographyData | null | undefined;
  className?: string;
}

const PLANET_COLORS: Record<string, string> = {
  Sun: "#C97A00",
  Moon: "#2563EB",
  Mercury: "#0D9488",
  Venus: "#00429D",
  Mars: "#C82333",
  Jupiter: "#0E8A5F",
  Saturn: "#0D1117",
  Rahu: "#6D28D9",
  Ketu: "#9333EA",
};

const PLANET_ABBR: Record<string, string> = {
  Sun: "SUN",
  Moon: "MON",
  Mercury: "MER",
  Venus: "VEN",
  Mars: "MAR",
  Jupiter: "JUP",
  Saturn: "SAT",
  Rahu: "RAH",
  Ketu: "KET",
};

const SVG_W = 1000;
const SVG_H = 500;

function lonLatToPoints(coords: Array<[number, number]>): string {
  return coords
    .map(([lon, lat]) => {
      const x = ((lon + 180) / 360) * SVG_W;
      const y = ((90 - lat) / 180) * SVG_H;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

const CONTINENT_POLYGONS: Array<{ id: string; points: string }> = [
  {
    id: "north-america",
    points: lonLatToPoints([
      [-168, 65],
      [-160, 71],
      [-140, 70],
      [-125, 72],
      [-100, 70],
      [-82, 65],
      [-78, 53],
      [-64, 58],
      [-55, 52],
      [-66, 44],
      [-75, 35],
      [-81, 25],
      [-83, 30],
      [-90, 29],
      [-97, 26],
      [-96, 19],
      [-87, 21],
      [-83, 10],
      [-78, 8],
      [-85, 11],
      [-92, 14],
      [-105, 20],
      [-112, 24],
      [-117, 32],
      [-124, 41],
      [-125, 49],
      [-136, 58],
      [-152, 60],
      [-162, 55],
    ]),
  },
  {
    id: "greenland",
    points: lonLatToPoints([
      [-52, 60],
      [-42, 60],
      [-20, 70],
      [-18, 81],
      [-45, 83],
      [-68, 77],
      [-55, 68],
    ]),
  },
  {
    id: "south-america",
    points: lonLatToPoints([
      [-78, 9],
      [-72, 12],
      [-62, 10],
      [-50, 1],
      [-35, -6],
      [-38, -14],
      [-41, -22],
      [-48, -28],
      [-54, -34],
      [-63, -41],
      [-68, -54],
      [-74, -52],
      [-74, -40],
      [-71, -30],
      [-70, -18],
      [-77, -12],
      [-81, -5],
      [-79, 2],
    ]),
  },
  {
    id: "uk",
    points: lonLatToPoints([
      [-6, 50],
      [1, 51],
      [1, 53],
      [-3, 58],
      [-6, 57],
      [-10, 54],
      [-9, 51],
    ]),
  },
  {
    id: "europe",
    points: lonLatToPoints([
      [-9, 37],
      [-9, 43],
      [-2, 43],
      [-4, 48],
      [2, 51],
      [8, 54],
      [9, 57],
      [5, 61],
      [15, 69],
      [28, 71],
      [40, 67],
      [55, 68],
      [58, 52],
      [45, 43],
      [36, 45],
      [29, 41],
      [23, 37],
      [16, 38],
      [12, 44],
      [6, 43],
      [3, 42],
      [0, 38],
      [-5, 36],
    ]),
  },
  {
    id: "africa",
    points: lonLatToPoints([
      [-17, 15],
      [-13, 28],
      [-6, 36],
      [10, 37],
      [12, 33],
      [25, 32],
      [33, 31],
      [43, 12],
      [51, 12],
      [49, 4],
      [41, -2],
      [40, -11],
      [35, -24],
      [28, -33],
      [18, -35],
      [14, -22],
      [12, -12],
      [9, 4],
      [2, 6],
      [-8, 5],
      [-16, 11],
    ]),
  },
  {
    id: "madagascar",
    points: lonLatToPoints([
      [44, -25],
      [47, -25],
      [50, -15],
      [48, -12],
      [44, -17],
    ]),
  },
  {
    id: "asia",
    points: lonLatToPoints([
      [28, 41],
      [36, 36],
      [35, 31],
      [43, 13],
      [54, 17],
      [60, 22],
      [56, 26],
      [50, 29],
      [52, 26],
      [62, 25],
      [68, 24],
      [73, 19],
      [77, 8],
      [80, 13],
      [86, 20],
      [92, 22],
      [97, 16],
      [100, 14],
      [104, 2],
      [104, 10],
      [109, 13],
      [108, 21],
      [116, 23],
      [121, 31],
      [120, 37],
      [124, 40],
      [129, 35],
      [131, 43],
      [141, 52],
      [140, 59],
      [160, 60],
      [178, 66],
      [170, 70],
      [135, 72],
      [105, 76],
      [85, 73],
      [68, 70],
      [58, 68],
      [58, 52],
      [45, 43],
      [36, 45],
    ]),
  },
  {
    id: "japan",
    points: lonLatToPoints([
      [130, 31],
      [136, 34],
      [141, 38],
      [145, 44],
      [140, 42],
      [136, 37],
      [131, 34],
    ]),
  },
  {
    id: "sumatra-java",
    points: lonLatToPoints([
      [95, 5],
      [105, -6],
      [114, -8],
      [106, -2],
      [98, 2],
    ]),
  },
  {
    id: "borneo",
    points: lonLatToPoints([
      [109, 1],
      [118, 5],
      [117, -3],
      [111, -3],
    ]),
  },
  {
    id: "australia",
    points: lonLatToPoints([
      [114, -22],
      [122, -17],
      [131, -12],
      [136, -12],
      [136, -15],
      [142, -11],
      [146, -18],
      [153, -27],
      [150, -37],
      [140, -38],
      [131, -32],
      [122, -34],
      [115, -34],
      [113, -26],
    ]),
  },
  {
    id: "new-zealand",
    points: lonLatToPoints([
      [167, -46],
      [174, -41],
      [178, -37],
      [174, -35],
      [172, -42],
    ]),
  },
];

function normalizeLon180(lon: number): number {
  let v = ((Number(lon) + 180) % 360 + 360) % 360 - 180;
  if (v === -180 && lon > 0) v = 180;
  return v;
}

function formatLongitude(lon: number): string {
  const norm = normalizeLon180(lon);
  const absVal = Math.abs(norm).toFixed(1);
  if (Math.abs(norm) < 0.05) return "0.0° PRIME";
  return norm > 0 ? `${absVal}° E` : `${absVal}° W`;
}

function parseRegions(regions: string[] | string | undefined): string[] {
  if (Array.isArray(regions)) return regions.filter(Boolean);
  if (typeof regions === "string" && regions.trim()) {
    return regions
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function AstroCartographyMap({
  cartography,
  className,
}: AstroCartographyMapProps) {
  const lines = useMemo(() => {
    const raw = cartography?.planetary_lines;
    if (!Array.isArray(raw)) return [];
    return raw.map((line) => {
      const lon180 = normalizeLon180(line.geo_lon ?? line.longitude ?? 0);
      const computedXPercent =
        typeof line.x_percent === "number" && Number.isFinite(line.x_percent)
          ? Math.max(1, Math.min(99, line.x_percent))
          : Math.max(1, Math.min(99, ((lon180 + 180) / 360) * 100));
      const powerLabel =
        typeof line.power === "number"
          ? `${Math.round(line.power)}%`
          : line.power
          ? String(line.power).toUpperCase()
          : "ACTIVE";
      return {
        ...line,
        longitude: lon180,
        x_percent: computedXPercent,
        line_type: String(line.line_type || "MC").toUpperCase(),
        powerLabel,
        regions: parseRegions(line.favorable_regions),
      };
    });
  }, [cartography]);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  if (!cartography) {
    return (
      <div className="p-6 border-[1.5px] border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568] text-center">
        ASTRO_CARTOGRAPHY_DATA_UNAVAILABLE
      </div>
    );
  }

  const safeIdx = lines.length > 0 ? Math.min(selectedIdx, lines.length - 1) : -1;
  const activeLine = safeIdx >= 0 ? lines[safeIdx] : null;

  const lonTicks = [-180, -120, -60, 0, 60, 120, 180];
  const latTicks = [60, 30, 0, -30, -60];

  const locationCards = [
    {
      key: "travel",
      title: "9th House · Ideal Travel Locations",
      sign: cartography.travel_sign,
      profile: cartography.travel_profile,
      icon: Plane,
      badgeBg: "bg-[#003F91] text-white",
    },
    {
      key: "settlement",
      title: "12th House · Foreign Settlement",
      sign: cartography.settlement_sign,
      profile: cartography.settlement_profile,
      icon: Home,
      badgeBg: "bg-[#0E8A5F] text-white",
    },
  ];

  return (
    <div className={cn("space-y-4", className)}>
      {/* Top Blueprint Map Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#F5F6F8] border-[1.5px] border-[#0D1117]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#003F91] text-white font-mono text-[11px] font-bold uppercase border border-[#0D1117]">
            <Globe className="w-3.5 h-3.5" />
            WORLD MERIDIAN PROJECTION
          </span>
          <span className="font-mono text-[11px] text-[#4A5568]">
            GRID: -180°W TO +180°E (0°..360°)
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] font-bold text-[#0D1117]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-[2px] bg-[#003F91] inline-block" /> MC
            (CULMINATING)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-[#C82333] inline-block" />{" "}
            AC (RISING)
          </span>
        </div>
      </div>

      {/* Interactive Blueprint SVG World Map */}
      <div className="relative border-[1.5px] border-[#0D1117] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[600px] relative">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-auto block select-none bg-[#F5F6F8]"
              role="img"
              aria-label="Astro-cartography blueprint world map with planetary meridians"
            >
              {/* Longitude Grid Lines (-180 to +180) */}
              {lonTicks.map((lon) => {
                const x = ((lon + 180) / 360) * SVG_W;
                const isPrime = lon === 0;
                return (
                  <g key={`lon-${lon}`}>
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={SVG_H}
                      stroke={isPrime ? "#003F91" : "#CBD5E1"}
                      strokeWidth={isPrime ? 1.2 : 0.9}
                      strokeDasharray={isPrime ? "4 3" : "2 4"}
                    />
                    <text
                      x={lon === 180 ? x - 4 : lon === -180 ? x + 4 : x}
                      y={SVG_H - 8}
                      textAnchor={
                        lon === 180 ? "end" : lon === -180 ? "start" : "middle"
                      }
                      className="fill-[#4A5568] font-mono text-[10px] font-bold"
                    >
                      {lon === 0
                        ? "0°"
                        : lon > 0
                        ? `+${lon}°`
                        : `${lon}°`}
                    </text>
                  </g>
                );
              })}

              {/* Latitude Grid Lines */}
              {latTicks.map((lat) => {
                const y = ((90 - lat) / 180) * SVG_H;
                const isEquator = lat === 0;
                return (
                  <g key={`lat-${lat}`}>
                    <line
                      x1={0}
                      y1={y}
                      x2={SVG_W}
                      y2={y}
                      stroke={isEquator ? "#0D1117" : "#CBD5E1"}
                      strokeWidth={isEquator ? 1.1 : 0.8}
                      strokeDasharray={isEquator ? "5 3" : "2 4"}
                      strokeOpacity={isEquator ? 0.55 : 0.8}
                    />
                    <text
                      x={8}
                      y={y - 4}
                      className="fill-[#4A5568] font-mono text-[9px] font-bold"
                    >
                      {lat === 0 ? "EQ 0°" : lat > 0 ? `${lat}°N` : `${Math.abs(lat)}°S`}
                    </text>
                  </g>
                );
              })}

              {/* World Continent Outlines */}
              <g>
                {CONTINENT_POLYGONS.map((poly) => (
                  <polygon
                    key={poly.id}
                    points={poly.points}
                    fill="#DCE7F9"
                    stroke="#003F91"
                    strokeWidth={1.3}
                    strokeLinejoin="round"
                  />
                ))}
              </g>

              {/* Planetary Power Lines */}
              {lines.map((line, idx) => {
                const x = (line.x_percent / 100) * SVG_W;
                const color = PLANET_COLORS[line.planet] || "#003F91";
                const isSelected = idx === safeIdx;
                const isRising = line.line_type === "AC" || line.line_type === "DC";
                const abbr = `${PLANET_ABBR[line.planet] || line.planet.slice(0, 3).toUpperCase()}-${line.line_type}`;
                const tagY = 18 + (idx % 3) * 20;

                return (
                  <g
                    key={`${line.planet}-${line.line_type}-${idx}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    {/* Highlight halo for active line */}
                    {isSelected && (
                      <line
                        x1={x}
                        y1={0}
                        x2={x}
                        y2={SVG_H}
                        stroke={color}
                        strokeWidth={9}
                        strokeOpacity={0.18}
                      />
                    )}

                    {/* Vertical Planetary Meridian */}
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={SVG_H}
                      stroke={color}
                      strokeWidth={isSelected ? 3 : 2}
                      strokeDasharray={isRising ? "6 4" : undefined}
                    />

                    {/* Invisible wider hit zone for effortless hover/click */}
                    <rect
                      x={x - 10}
                      y={0}
                      width={20}
                      height={SVG_H}
                      fill="transparent"
                    />

                    {/* Top Line Label Chip */}
                    <rect
                      x={Math.max(4, Math.min(SVG_W - 60, x - 27))}
                      y={tagY - 11}
                      width={54}
                      height={16}
                      fill={isSelected ? color : "#FFFFFF"}
                      stroke="#0D1117"
                      strokeWidth={1.2}
                    />
                    <text
                      x={Math.max(31, Math.min(SVG_W - 33, x))}
                      y={tagY}
                      textAnchor="middle"
                      className={cn(
                        "font-mono text-[9.5px] font-extrabold",
                        isSelected ? "fill-white" : "fill-[#0D1117]"
                      )}
                    >
                      {abbr}
                    </text>

                    <title>
                      {`${line.planet} ${line.line_type} (${formatLongitude(line.longitude)}) — ${line.theme || ""}`}
                    </title>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Planetary Line Selector Chips + Live Inspector Panel */}
        {lines.length > 0 ? (
          <div className="border-t-[1.5px] border-[#0D1117] bg-white p-3 sm:p-4 space-y-3">
            {/* Clickable Meridian Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase text-[#4A5568] mr-1">
                MERIDIANS:
              </span>
              {lines.map((line, idx) => {
                const color = PLANET_COLORS[line.planet] || "#003F91";
                const isSelected = idx === safeIdx;
                return (
                  <button
                    key={`btn-${line.planet}-${line.line_type}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={cn(
                      "px-2.5 py-1 border-[1.5px] border-[#0D1117] font-mono text-[11px] font-bold uppercase flex items-center gap-1.5 cursor-pointer transition-all",
                      isSelected
                        ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                        : "bg-[#F5F6F8] text-[#0D1117] hover:bg-[#E8EFFA]"
                    )}
                  >
                    <span
                      className="w-2 h-2 border border-[#0D1117] shrink-0"
                      style={{
                        backgroundColor: isSelected ? "#FFFFFF" : color,
                      }}
                    />
                    <span>
                      {line.planet} · {line.line_type}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Line Inspector */}
            {activeLine && (
              <div className="p-3 sm:p-4 bg-[#E8EFFA] border-[1.5px] border-[#0D1117] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-white border border-[#0D1117]"
                      style={{
                        backgroundColor:
                          PLANET_COLORS[activeLine.planet] || "#003F91",
                      }}
                    >
                      {activeLine.planet} {activeLine.line_type} LINE
                    </span>
                    <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[11px] font-bold text-[#0D1117]">
                      LON: {formatLongitude(activeLine.longitude)}
                    </span>
                    <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[11px] font-bold text-[#003F91]">
                      POWER: {activeLine.powerLabel}
                    </span>
                  </div>

                  {activeLine.theme && (
                    <p className="text-sm text-[#0D1117] font-medium leading-relaxed">
                      {activeLine.theme}
                    </p>
                  )}
                </div>

                {activeLine.regions && activeLine.regions.length > 0 && (
                  <div className="md:max-w-xs shrink-0 space-y-1">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#003F91] flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> FAVORABLE REGIONS
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeLine.regions.map((region, rIdx) => (
                        <span
                          key={rIdx}
                          className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold text-[#0D1117]"
                        >
                          {region}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="border-t-[1.5px] border-[#0D1117] bg-[#F5F6F8] px-4 py-2.5 font-mono text-[11px] text-[#4A5568] flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-[#003F91]" />
            <span>
              Planetary meridian lines unavailable in payload — displaying 9th
              House Travel & 12th House Settlement locational profiles below.
            </span>
          </div>
        )}
      </div>

      {/* 9th-House Travel & 12th-House Settlement Detail Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {locationCards.map((card) => {
          const Icon = card.icon;
          const profile = card.profile;
          if (!profile) return null;
          return (
            <div
              key={card.key}
              className="border-[1.5px] border-[#0D1117] bg-white shadow-[3px_3px_0px_#0D1117] flex flex-col justify-between"
            >
              <div className="px-4 py-2.5 border-b-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#003F91]" />
                  <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
                    {card.title}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5">
                  {profile.element && (
                    <span className="px-2 py-0.5 bg-white border border-[#0D1117] font-mono text-[10px] font-bold uppercase text-[#0D1117]">
                      {profile.element}
                    </span>
                  )}
                  <span
                    className={cn(
                      "px-2 py-0.5 border border-[#0D1117] font-mono text-[10px] font-bold uppercase",
                      card.badgeBg
                    )}
                  >
                    {card.sign}
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-sm text-[#0D1117] leading-relaxed">
                  {profile.ideal_geography}
                </p>
                <div className="p-2.5 bg-[#F5F6F8] border border-[#0D1117] text-xs text-[#4A5568]">
                  <span className="font-mono font-bold uppercase text-[#0D1117]">
                    VIBE:{" "}
                  </span>
                  {profile.vibe}
                </div>
                {profile.example_cities && (
                  <div className="pt-2 border-t border-[#E2E6EE] flex items-start gap-2 font-mono text-xs text-[#003F91]">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{profile.example_cities}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AstroCartographyMap;
