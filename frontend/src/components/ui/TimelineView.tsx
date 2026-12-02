"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import { Clock, Star, Calendar, ChevronDown, ChevronUp } from "lucide-react";
import { OsWindow } from "@/components/os/OsWindow";

interface Antardasha {
  lord: string;
  start: string;
  end: string;
}

interface Mahadasha {
  lord: string;
  start: string;
  end: string;
  antardashas: Antardasha[];
}

interface TimelineViewProps {
  timeline: Mahadasha[];
}

const emptySubscribe = () => () => {};

export default function TimelineView({ timeline }: TimelineViewProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const currentDate = useMemo(() => (isClient ? new Date() : null), [isClient]);
  const [userExpanded, setUserExpanded] = useState<Record<number, boolean>>({});

  if (!timeline || timeline.length === 0) return null;

  const isCurrentPeriod = (start: string, end: string) => {
    if (!currentDate) return false;
    return currentDate >= new Date(start) && currentDate < new Date(end);
  };

  const isPastPeriod = (end: string) => {
    if (!currentDate) return false;
    return currentDate >= new Date(end);
  };

  const toggleExpand = (idx: number, defaultOpen: boolean) => {
    setUserExpanded((prev) => ({
      ...prev,
      [idx]: !(prev[idx] ?? defaultOpen),
    }));
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <section className="w-full max-w-5xl mx-auto mt-12">
      <OsWindow
        title="VIMSHOTTARI-DASHA.TIMELINE"
        badge="120-YEAR CYCLE"
        variant="white"
        showScrollbar
      >
        <div className="mb-6 pb-4 border-b-[1.5px] border-[#0D1117] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0D1117] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#003F91]" />
              Planetary Dasha Timeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Click any Mahadasha row to inspect its Antardasha sub-chapters.
            </p>
          </div>
          <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-1 bg-[#E8EFFA] text-[#003F91] border border-[#0D1117] self-start sm:self-center">
            {timeline.length} Major Chapters
          </span>
        </div>

        <div className="space-y-4">
          {timeline.map((md, idx) => {
            const isCurrentMd = isCurrentPeriod(md.start, md.end);
            const isPastMd = isPastPeriod(md.end);
            const isExpanded = userExpanded[idx] ?? isCurrentMd;

            return (
              <div
                key={`${md.lord}-${idx}`}
                className={`border-[1.5px] border-[#0D1117] transition-colors ${
                  isCurrentMd
                    ? "bg-[#E8EFFA] shadow-[3px_3px_0px_#003F91]"
                    : isPastMd
                    ? "bg-[#F5F6F8] opacity-75"
                    : "bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(idx, isCurrentMd)}
                  className="w-full p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#E8EFFA]/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 border-[1.5px] border-[#0D1117] flex items-center justify-center shrink-0 ${
                        isCurrentMd
                          ? "bg-[#003F91] text-white"
                          : "bg-white text-[#0D1117]"
                      }`}
                    >
                      {isCurrentMd ? (
                        <Star className="w-4 h-4" />
                      ) : (
                        <Calendar className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-bold text-[#0D1117]">
                          {md.lord} Mahadasha
                        </h3>
                        {isCurrentMd && (
                          <span className="px-2 py-0.5 bg-[#0E8A5F] text-white font-mono text-[10px] font-bold uppercase border border-[#0D1117]">
                            Active Now
                          </span>
                        )}
                        {isPastMd && (
                          <span className="px-2 py-0.5 bg-white text-slate-600 font-mono text-[10px] font-bold uppercase border border-[#0D1117]">
                            Completed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 bg-white border border-[#0D1117] text-[#0D1117]">
                      {formatDate(md.start)} — {formatDate(md.end)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#003F91]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#0D1117]" />
                    )}
                  </div>
                </button>

                {isExpanded && md.antardashas && md.antardashas.length > 0 && (
                  <div className="p-4 border-t-[1.5px] border-[#0D1117] bg-white">
                    <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#003F91] mb-3">
                      Antardasha Sub-Periods ({md.lord})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {md.antardashas.map((ad, adIdx) => {
                        const isCurrentAd = isCurrentPeriod(ad.start, ad.end);
                        const isPastAd = isPastPeriod(ad.end);
                        return (
                          <div
                            key={`${ad.lord}-${adIdx}`}
                            className={`p-3 border-[1.5px] border-[#0D1117] flex flex-col gap-1 ${
                              isCurrentAd
                                ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                                : isPastAd
                                ? "bg-[#F5F6F8] text-slate-600"
                                : "bg-white text-[#0D1117]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold uppercase">
                                {md.lord} / {ad.lord}
                              </span>
                              {isCurrentAd && (
                                <span className="px-1.5 py-0.5 bg-white text-[#003F91] font-mono text-[9px] font-bold uppercase">
                                  NOW
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-mono text-[10px] ${
                                isCurrentAd ? "text-white/85" : "text-slate-600"
                              }`}
                            >
                              {formatDate(ad.start)} → {formatDate(ad.end)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </OsWindow>
    </section>
  );
}
