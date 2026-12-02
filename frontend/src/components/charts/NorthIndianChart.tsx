"use client";

import React from "react";

export interface PlanetInfo {
  name: string;
  degree?: number;
  isExalted?: boolean;
  isDebilitated?: boolean;
  isVargottama?: boolean;
  isPushkara?: boolean;
}

export interface HouseData {
  houseNumber: number;
  rashiNumber: number; // 1-12
  planets: PlanetInfo[];
}

export interface NorthIndianChartProps {
  houses: HouseData[];
  className?: string;
  title?: string;
}

export default function NorthIndianChart({
  houses,
  className = "",
  title,
}: NorthIndianChartProps) {
  const s = 400;
  const cx = s / 2;
  const cy = s / 2;

  const lines = [
    { x1: 0, y1: 0, x2: s, y2: 0 },
    { x1: s, y1: 0, x2: s, y2: s },
    { x1: s, y1: s, x2: 0, y2: s },
    { x1: 0, y1: s, x2: 0, y2: 0 },
    { x1: 0, y1: 0, x2: s, y2: s },
    { x1: s, y1: 0, x2: 0, y2: s },
    { x1: cx, y1: 0, x2: s, y2: cy },
    { x1: s, y1: cy, x2: cx, y2: s },
    { x1: cx, y1: s, x2: 0, y2: cy },
    { x1: 0, y1: cy, x2: cx, y2: 0 },
  ];

  const housePositions: Record<number, { cx: number; cy: number }> = {
    1: { cx: 200, cy: 100 },
    2: { cx: 100, cy: 48 },
    3: { cx: 48, cy: 100 },
    4: { cx: 100, cy: 200 },
    5: { cx: 48, cy: 300 },
    6: { cx: 100, cy: 352 },
    7: { cx: 200, cy: 300 },
    8: { cx: 300, cy: 352 },
    9: { cx: 352, cy: 300 },
    10: { cx: 300, cy: 200 },
    11: { cx: 352, cy: 100 },
    12: { cx: 300, cy: 48 },
  };

  const rashiNumberPositions: Record<number, { x: number; y: number }> = {
    1: { x: 200, y: 24 },
    2: { x: 100, y: 16 },
    3: { x: 16, y: 100 },
    4: { x: 26, y: 200 },
    5: { x: 16, y: 300 },
    6: { x: 100, y: 384 },
    7: { x: 200, y: 376 },
    8: { x: 300, y: 384 },
    9: { x: 384, y: 300 },
    10: { x: 374, y: 200 },
    11: { x: 384, y: 100 },
    12: { x: 300, y: 16 },
  };

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {title && (
        <h3 className="mb-3 font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[#003F91] border border-[#0D1117] bg-[#E8EFFA] px-3 py-1">
          {title}
        </h3>
      )}

      <div className="relative w-full max-w-[400px] border-[2px] border-[#0D1117] bg-white shadow-[4px_4px_0px_#0D1117]">
        <svg viewBox={`0 0 ${s} ${s}`} className="w-full h-auto aspect-square block bg-white">
          {/* Subtle Blueprint Background Tints */}
          <defs>
            <pattern id="chartGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#EEF2F8" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={s} height={s} fill="url(#chartGrid)" />

          {/* Highlight House 1 (Lagna) diamond subtly */}
          <polygon
            points={`${cx},0 ${s * 0.75},${cy * 0.5} ${cx},${cy} ${s * 0.25},${cy * 0.5}`}
            fill="rgba(0, 63, 145, 0.05)"
          />

          {/* Draw Chart Geometry */}
          {lines.map((line, idx) => (
            <line
              key={idx}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={idx < 4 ? "#0D1117" : "#003F91"}
              strokeWidth={idx < 4 ? "2.5" : "1.6"}
            />
          ))}

          {/* Render House Contents */}
          {houses.map((house) => {
            const pos = housePositions[house.houseNumber];
            const rashiPos = rashiNumberPositions[house.houseNumber];
            if (!pos || !rashiPos) return null;

            const step = house.planets.length >= 4 ? 12 : 14;
            const fontSizeClass = house.planets.length >= 4 ? "text-[10px]" : "text-[11px]";

            return (
              <g key={`house-${house.houseNumber}`}>
                {/* Rashi Number Badge */}
                <circle
                  cx={rashiPos.x}
                  cy={rashiPos.y}
                  r="9"
                  fill="#E8EFFA"
                  stroke="#003F91"
                  strokeWidth="1"
                />
                <text
                  x={rashiPos.x}
                  y={rashiPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-[#003F91] font-mono text-[10px] font-bold select-none"
                >
                  {house.rashiNumber}
                </text>

                {/* Planets */}
                {house.planets.length > 0 && (
                  <g>
                    {house.planets.map((p, idx) => {
                      const yOffset = (idx - (house.planets.length - 1) / 2) * step;
                      const degStr =
                        p.degree !== undefined ? `${Math.floor(p.degree)}°` : "";

                      return (
                        <text
                          key={`${p.name}-${idx}`}
                          x={pos.cx}
                          y={pos.cy + yOffset}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className={`fill-[#0D1117] font-mono ${fontSizeClass} font-bold tracking-tight select-none`}
                        >
                          {p.name.substring(0, 2).toUpperCase()} {degStr}
                          {p.isExalted && <tspan fill="#0E8A5F"> ↑</tspan>}
                          {p.isDebilitated && <tspan fill="#C82333"> ↓</tspan>}
                          {p.isVargottama && <tspan fill="#003F91"> ★</tspan>}
                          {p.isPushkara && <tspan fill="#C97A00"> ◆</tspan>}
                        </text>
                      );
                    })}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Crisp Symbol Key */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-[#0D1117]/80">
        <span className="text-[#0E8A5F] font-bold">↑ Exalted</span>
        <span className="text-[#C82333] font-bold">↓ Debilitated</span>
        <span className="text-[#003F91] font-bold">★ Vargottama</span>
        <span className="text-[#C97A00] font-bold">◆ Pushkara</span>
      </div>
    </div>
  );
}
