"use client";

import React, { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface OsWindowProps {
  title: string;
  badge?: string;
  variant?: "white" | "cobalt" | "grid";
  stacked?: boolean;
  showScrollbar?: boolean;
  headerRight?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

export function OsWindow({
  title,
  badge,
  variant = "white",
  stacked = false,
  showScrollbar = false,
  headerRight,
  className,
  bodyClassName,
  children,
}: OsWindowProps) {
  const isCobalt = variant === "cobalt";
  const isGrid = variant === "grid";

  const surfaceClass = isCobalt
    ? "bg-[#003F91] text-white"
    : isGrid
    ? "bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]"
    : "bg-white text-[#0D1117]";

  const titlebarBg = isCobalt
    ? "bg-[#002B6B] text-white border-b-[1.5px] border-[#0D1117]"
    : "bg-[#FFFFFF] text-[#0D1117] border-b-[1.5px] border-[#0D1117]";

  const dotBorder = isCobalt ? "border-white/90" : "border-[#0D1117]";
  const controlBox = isCobalt
    ? "border-white/50 text-white/90 bg-[#003F91]"
    : "border-[#0D1117] text-[#0D1117] bg-[#F5F6F8]";

  return (
    <div className={cn("relative", stacked && "pb-2 pr-2", className)}>
      {stacked && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 translate-x-2 translate-y-2 border-[1.5px] border-[#0D1117] pointer-events-none",
            isCobalt ? "bg-[#001B44]" : "bg-[#DCE7F9]"
          )}
        />
      )}

      <div
        className={cn(
          "relative border-[1.5px] border-[#0D1117] flex flex-col overflow-hidden",
          isCobalt ? "shadow-[4px_4px_0px_#001B44]" : "shadow-[4px_4px_0px_#0D1117]",
          surfaceClass
        )}
      >
        {/* Retro-OS Titlebar */}
        <div
          className={cn(
            "px-3 sm:px-4 py-2 flex items-center justify-between gap-3 select-none shrink-0",
            titlebarBg
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {/* 3 crisp OS circle rings */}
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className={cn("w-2.5 h-2.5 rounded-full border-[1.5px]", dotBorder)} />
              <span className={cn("w-2.5 h-2.5 rounded-full border-[1.5px]", dotBorder)} />
              <span className={cn("w-2.5 h-2.5 rounded-full border-[1.5px]", dotBorder)} />
            </div>

            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">
              {title}
            </span>

            {badge && (
              <span
                className={cn(
                  "px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider border shrink-0",
                  isCobalt
                    ? "bg-white text-[#003F91] border-white"
                    : "bg-[#003F91] text-white border-[#0D1117]"
                )}
              >
                {badge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
            <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
              <span
                className={cn(
                  "w-5 h-5 border flex items-center justify-center font-mono text-[10px] leading-none font-bold",
                  controlBox
                )}
              >
                —
              </span>
              <span
                className={cn(
                  "w-5 h-5 border flex items-center justify-center font-mono text-[10px] leading-none font-bold",
                  controlBox
                )}
              >
                □
              </span>
              <span
                className={cn(
                  "w-5 h-5 border flex items-center justify-center font-mono text-[10px] leading-none font-bold",
                  controlBox
                )}
              >
                ×
              </span>
            </div>
          </div>
        </div>

        {/* Window Content Body */}
        <div className={cn("flex-1 p-4 sm:p-6", bodyClassName)}>{children}</div>

        {/* Optional Retro Bottom Scrollbar Accent */}
        {showScrollbar && (
          <div
            aria-hidden="true"
            className={cn(
              "h-3.5 border-t-[1.5px] border-[#0D1117] flex items-center justify-between px-1",
              isCobalt ? "bg-[#002B6B]" : "bg-[#E9EEF7]"
            )}
          >
            <span className="text-[9px] font-mono leading-none px-1">◀</span>
            <div className="flex-1 mx-1 h-1.5 border border-[#0D1117] bg-white relative overflow-hidden">
              <div className="h-full w-1/3 bg-[#003F91]" />
            </div>
            <span className="text-[9px] font-mono leading-none px-1">▶</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default OsWindow;
