"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface MatrixCell {
  label: string;
  value: number;
  max: number;
  sublabel?: string;
}

interface OsMatrixGridProps {
  cells: MatrixCell[];
  columns?: number;
  className?: string;
}

/**
 * Cobalt-to-White Heatmap Grid inspired by Slide 8 Confusion Matrix.
 */
export function OsMatrixGrid({ cells, columns = 4, className }: OsMatrixGridProps) {
  const getCellStyle = (ratio: number) => {
    const r = Math.max(0, Math.min(1, ratio));
    if (r >= 0.85) return "bg-[#002B6B] text-white";
    if (r >= 0.65) return "bg-[#00429D] text-white";
    if (r >= 0.45) return "bg-[#5B8AD4] text-white";
    if (r >= 0.25) return "bg-[#DCE7F9] text-[#0D1117]";
    return "bg-white text-[#0D1117]";
  };

  const gridColsClass =
    columns === 2
      ? "grid-cols-2"
      : columns === 3
      ? "grid-cols-2 sm:grid-cols-3"
      : "grid-cols-2 sm:grid-cols-4";

  return (
    <div
      className={cn(
        "grid border-t-[1.5px] border-l-[1.5px] border-[#0D1117]",
        gridColsClass,
        className
      )}
    >
      {cells.map((cell, idx) => {
        const ratio = cell.max > 0 ? cell.value / cell.max : 0;
        return (
          <div
            key={`${cell.label}-${idx}`}
            className={cn(
              "p-3 sm:p-4 border-r-[1.5px] border-b-[1.5px] border-[#0D1117] flex flex-col justify-between gap-2 transition-colors",
              getCellStyle(ratio)
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider leading-tight">
                {cell.label}
              </span>
              <span className="font-mono text-xs font-extrabold px-1.5 py-0.5 border border-current">
                {cell.value}/{cell.max}
              </span>
            </div>
            {cell.sublabel && (
              <p className="font-mono text-[10px] opacity-85 truncate">
                {cell.sublabel}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default OsMatrixGrid;
