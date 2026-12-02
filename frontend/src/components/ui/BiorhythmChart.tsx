"use client";

import React, { useMemo, useState } from "react";
import { Activity, Brain, Heart, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BiorhythmTimelinePoint {
  day_offset: number;
  date: string;
  physical: number;
  emotional: number;
  intellectual: number;
}

export interface BiorhythmCycle {
  value: number;
  status?: string;
  meaning?: string;
}

export interface BiorhythmData {
  target_date?: string;
  days_lived: number;
  physical_cycle: BiorhythmCycle;
  emotional_cycle: BiorhythmCycle;
  intellectual_cycle: BiorhythmCycle;
  timeline?: BiorhythmTimelinePoint[];
}

interface BiorhythmChartProps {
  biorhythms: BiorhythmData | null | undefined;
  showCycleCards?: boolean;
  className?: string;
}

const SERIES_META = [
  {
    key: "intellectual" as const,
    label: "Intellectual",
    periodLabel: "33D CYCLE",
    color: "#00429D",
    tintBg: "bg-[#E8EFFA]",
    icon: Brain,
  },
  {
    key: "physical" as const,
    label: "Physical",
    periodLabel: "23D CYCLE",
    color: "#0E8A5F",
    tintBg: "bg-[#E7F6F0]",
    icon: Zap,
  },
  {
    key: "emotional" as const,
    label: "Emotional",
    periodLabel: "28D CYCLE",
    color: "#C82333",
    tintBg: "bg-[#FDECEC]",
    icon: Heart,
  },
];

function computeDeterministicTimeline(
  daysLived: number,
  targetDateStr?: string
): BiorhythmTimelinePoint[] {
  const baseDate = targetDateStr
    ? new Date(`${targetDateStr}T00:00:00Z`)
    : new Date();
  const validBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  return Array.from({ length: 30 }, (_, i) => {
    const t = daysLived + i;
    const d = new Date(validBase.getTime() + i * 86_400_000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");

    return {
      day_offset: i,
      date: `${yyyy}-${mm}-${dd}`,
      physical: Math.round(Math.sin((2 * Math.PI * t) / 23) * 1000) / 10,
      emotional: Math.round(Math.sin((2 * Math.PI * t) / 28) * 1000) / 10,
      intellectual: Math.round(Math.sin((2 * Math.PI * t) / 33) * 1000) / 10,
    };
  });
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[1]}/${parts[2]}`;
}

export function BiorhythmChart({
  biorhythms,
  showCycleCards = true,
  className,
}: BiorhythmChartProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [visibleSeries, setVisibleSeries] = useState<Record<string, boolean>>({
    intellectual: true,
    physical: true,
    emotional: true,
  });

  const timeline = useMemo(() => {
    if (!biorhythms) return [];
    if (Array.isArray(biorhythms.timeline) && biorhythms.timeline.length > 0) {
      return biorhythms.timeline.map((pt, i) => ({
        day_offset: pt.day_offset ?? i,
        date: pt.date || `D+${i}`,
        physical: Number(pt.physical ?? 0),
        emotional: Number(pt.emotional ?? 0),
        intellectual: Number(pt.intellectual ?? 0),
      }));
    }
    return computeDeterministicTimeline(
      Number(biorhythms.days_lived || 0),
      biorhythms.target_date
    );
  }, [biorhythms]);

  if (!biorhythms || timeline.length === 0) {
    return (
      <div className="p-6 border-[1.5px] border-dashed border-[#0D1117] bg-[#F5F6F8] font-mono text-xs text-[#4A5568] text-center">
        BIORHYTHM_DATA_UNAVAILABLE
      </div>
    );
  }

  const safeIdx = Math.min(selectedIdx, timeline.length - 1);
  const activePoint = timeline[safeIdx];

  // SVG Blueprint Geometry
  const svgW = 760;
  const svgH = 280;
  const pad = { left: 48, right: 20, top: 24, bottom: 38 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const getX = (idx: number) =>
    pad.left + (idx / Math.max(1, timeline.length - 1)) * plotW;
  const getY = (val: number) => {
    const clamped = Math.max(-100, Math.min(100, val));
    return pad.top + ((100 - clamped) / 200) * plotH;
  };

  const buildPolyline = (key: "physical" | "emotional" | "intellectual") =>
    timeline
      .map((pt, idx) => `${getX(idx).toFixed(1)},${getY(pt[key]).toFixed(1)}`)
      .join(" ");

  const yTicks = [100, 50, 0, -50, -100];
  const zeroY = getY(0);
  const activeX = getX(safeIdx);
  const colWidth = plotW / Math.max(1, timeline.length - 1);

  const toggleSeries = (key: string) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Prevent hiding all three curves
      if (!next.intellectual && !next.physical && !next.emotional) return prev;
      return next;
    });
  };

  const cycleCards = [
    {
      ...SERIES_META[0],
      cycle: biorhythms.intellectual_cycle,
    },
    {
      ...SERIES_META[1],
      cycle: biorhythms.physical_cycle,
    },
    {
      ...SERIES_META[2],
      cycle: biorhythms.emotional_cycle,
    },
  ];

  const isCriticalDay =
    Math.abs(activePoint.physical) < 10 ||
    Math.abs(activePoint.emotional) < 10 ||
    Math.abs(activePoint.intellectual) < 10;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Top Telemetry & Interactive Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#F5F6F8] border-[1.5px] border-[#0D1117]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#003F91] text-white font-mono text-[11px] font-bold uppercase border border-[#0D1117]">
            <Activity className="w-3.5 h-3.5" />
            DAYS_LIVED: {Number(biorhythms.days_lived || 0).toLocaleString()}
          </span>
          <span className="px-2.5 py-1 bg-white text-[#0D1117] font-mono text-[11px] font-bold border border-[#0D1117]">
            {safeIdx === 0 ? "TODAY" : `D+${activePoint.day_offset}`} ·{" "}
            {activePoint.date}
          </span>
          {isCriticalDay && (
            <span className="px-2 py-1 bg-[#FEF4E4] text-[#C97A00] border border-[#C97A00] font-mono text-[10px] font-bold uppercase">
              CRITICAL_CROSSOVER
            </span>
          )}
        </div>

        {/* Toggleable Series Legend */}
        <div className="flex flex-wrap items-center gap-2">
          {SERIES_META.map((s) => {
            const active = visibleSeries[s.key];
            const val = activePoint[s.key];
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key)}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-1 border-[1.5px] border-[#0D1117] font-mono text-[11px] font-bold transition-all cursor-pointer",
                  active
                    ? "bg-white text-[#0D1117] shadow-[2px_2px_0px_#0D1117]"
                    : "bg-[#E2E6EE] text-[#4A5568] opacity-60"
                )}
                title={`Toggle ${s.label} wave`}
              >
                <span
                  className="w-2.5 h-2.5 inline-block border border-[#0D1117]"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label.toUpperCase()}</span>
                <span style={{ color: s.color }}>
                  {val > 0 ? `+${val.toFixed(1)}%` : `${val.toFixed(1)}%`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 30-Day Blueprint SVG Wave Graph */}
      <div className="border-[1.5px] border-[#0D1117] bg-white bg-blueprint-grid p-2 sm:p-3 overflow-x-auto">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="30-day biorhythm multi-line wave chart"
          >
            {/* Positive & Negative Quadrant Tints */}
            <rect
              x={pad.left}
              y={pad.top}
              width={plotW}
              height={zeroY - pad.top}
              fill="#E8EFFA"
              fillOpacity={0.35}
            />
            <rect
              x={pad.left}
              y={zeroY}
              width={plotW}
              height={pad.top + plotH - zeroY}
              fill="#FDECEC"
              fillOpacity={0.22}
            />

            {/* Horizontal Grid Lines & Percentage Labels */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              const isZero = tick === 0;
              return (
                <g key={tick}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={svgW - pad.right}
                    y2={y}
                    stroke={isZero ? "#0D1117" : "#CBD5E1"}
                    strokeWidth={isZero ? 1.5 : 1}
                    strokeDasharray={isZero ? "5 3" : "2 3"}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#0D1117] font-mono text-[10px] font-bold"
                  >
                    {tick > 0 ? `+${tick}%` : `${tick}%`}
                  </text>
                </g>
              );
            })}

            {/* Zero Axis Label Tag */}
            <text
              x={svgW - pad.right - 4}
              y={zeroY - 5}
              textAnchor="end"
              className="fill-[#0D1117] font-mono text-[9px] font-bold opacity-75"
            >
              0% CRITICAL AXIS
            </text>

            {/* Vertical Day Grid Ticks (Every 5 Days) */}
            {timeline.map((pt, idx) => {
              const showTick =
                idx === 0 || idx === timeline.length - 1 || idx % 5 === 0;
              if (!showTick) return null;
              const x = getX(idx);
              return (
                <g key={pt.date + idx}>
                  <line
                    x1={x}
                    y1={pad.top}
                    x2={x}
                    y2={pad.top + plotH}
                    stroke="#CBD5E1"
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={svgH - 18}
                    textAnchor="middle"
                    className="fill-[#0D1117] font-mono text-[9px] font-bold"
                  >
                    {idx === 0 ? "TODAY" : `D+${pt.day_offset}`}
                  </text>
                  <text
                    x={x}
                    y={svgH - 6}
                    textAnchor="middle"
                    className="fill-[#4A5568] font-mono text-[8.5px]"
                  >
                    {formatShortDate(pt.date)}
                  </text>
                </g>
              );
            })}

            {/* Plot Frame Border */}
            <rect
              x={pad.left}
              y={pad.top}
              width={plotW}
              height={plotH}
              fill="none"
              stroke="#0D1117"
              strokeWidth={1.5}
            />

            {/* Active Selected Day Crosshair */}
            <line
              x1={activeX}
              y1={pad.top}
              x2={activeX}
              y2={pad.top + plotH}
              stroke="#003F91"
              strokeWidth={1.5}
            />

            {/* Wave Curves */}
            {SERIES_META.map((s) =>
              visibleSeries[s.key] ? (
                <polyline
                  key={s.key}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={buildPolyline(s.key)}
                />
              ) : null
            )}

            {/* Active Day Vertex Markers */}
            {SERIES_META.map((s) =>
              visibleSeries[s.key] ? (
                <circle
                  key={`${s.key}-dot`}
                  cx={activeX}
                  cy={getY(activePoint[s.key])}
                  r={5}
                  fill="#FFFFFF"
                  stroke={s.color}
                  strokeWidth={2.5}
                />
              ) : null
            )}

            {/* Interactive Hit Columns for Hover & Click */}
            {timeline.map((pt, idx) => {
              const xCenter = getX(idx);
              const rectX = Math.max(pad.left, xCenter - colWidth / 2);
              const rectW =
                idx === 0 || idx === timeline.length - 1
                  ? colWidth / 2
                  : colWidth;
              return (
                <rect
                  key={`hit-${idx}`}
                  x={rectX}
                  y={pad.top}
                  width={rectW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <title>
                    {`${pt.date} (D+${pt.day_offset}) — Intellectual: ${pt.intellectual.toFixed(1)}%, Physical: ${pt.physical.toFixed(1)}%, Emotional: ${pt.emotional.toFixed(1)}%`}
                  </title>
                </rect>
              );
            })}
          </svg>
        </div>

        <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-[#4A5568] border-t border-[#E2E6EE] pt-2">
          <span>HOVER OR CLICK ANY DAY COLUMN TO INSPECT WAVE AMPLITUDE</span>
          <span>30-DAY SINE PROJECTION (23D / 28D / 33D)</span>
        </div>
      </div>

      {/* Individual Cycle Breakdown Cards */}
      {showCycleCards && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {cycleCards.map((item) => {
            const Icon = item.icon;
            const val = Number(item.cycle?.value ?? 0);
            const isHigh = val >= 0;
            const statusText = item.cycle?.status || (isHigh ? "High" : "Low");
            return (
              <div
                key={item.key}
                className="border-[1.5px] border-[#0D1117] bg-white p-4 shadow-[3px_3px_0px_#0D1117] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "w-7 h-7 border-[1.5px] border-[#0D1117] flex items-center justify-center",
                          item.tintBg
                        )}
                      >
                        <Icon
                          className="w-4 h-4"
                          style={{ color: item.color }}
                        />
                      </span>
                      <div>
                        <p className="font-mono text-xs font-bold uppercase text-[#0D1117]">
                          {item.label}
                        </p>
                        <p className="font-mono text-[10px] text-[#4A5568]">
                          {item.periodLabel}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "px-2 py-0.5 font-mono text-[10px] font-bold uppercase border border-[#0D1117]",
                        isHigh
                          ? "bg-[#E7F6F0] text-[#0E8A5F]"
                          : "bg-[#FDECEC] text-[#C82333]"
                      )}
                    >
                      {statusText}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between mt-3">
                    <span
                      className="font-mono text-2xl font-extrabold"
                      style={{ color: item.color }}
                    >
                      {val > 0 ? `+${val.toFixed(1)}%` : `${val.toFixed(1)}%`}
                    </span>
                    <span className="font-mono text-[10px] text-[#4A5568]">
                      TODAY SNAPSHOT
                    </span>
                  </div>

                  {/* Amplitude Bar (-100 to +100 mapped around center) */}
                  <div className="mt-2 h-2.5 w-full bg-[#F5F6F8] border border-[#0D1117] relative overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1.5px] bg-[#0D1117] z-10" />
                    <div
                      className="absolute top-0 bottom-0 transition-all"
                      style={{
                        backgroundColor: item.color,
                        left: isHigh
                          ? "50%"
                          : `${Math.max(0, 50 - Math.abs(val) / 2)}%`,
                        width: `${Math.min(50, Math.abs(val) / 2)}%`,
                      }}
                    />
                  </div>
                </div>

                {item.cycle?.meaning && (
                  <p className="text-xs text-[#4A5568] leading-relaxed border-t border-[#E2E6EE] pt-2">
                    {item.cycle.meaning}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default BiorhythmChart;
